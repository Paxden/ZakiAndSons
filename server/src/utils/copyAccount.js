// Copies one person's account (their user, companies and documents) from one database to another.
// The source is only ever read. Documents keep their ids, so every link between them still works and the
// copy can be run again safely: it overwrites by id and never creates duplicates.
export async function copyAccount({ source, target, email, apply = false }) {
  const wanted = String(email || '').trim().toLowerCase();
  if (!wanted) throw new Error('An email is required');

  const user = await source.collection('users').findOne({ email: wanted });
  if (!user) throw new Error('No account with that email was found in the source database');

  const businesses = await source.collection('businesses').find({ owner: user._id }).toArray();
  const ids = businesses.map((b) => b._id);
  const receipts = ids.length ? await source.collection('receipts').find({ business: { $in: ids } }).toArray() : [];

  const clash = await target.collection('users').findOne({ email: wanted });
  if (clash && String(clash._id) !== String(user._id)) {
    throw new Error('The target database already has a different account with this email. Nothing was copied.');
  }

  const byType = {};
  for (const r of receipts) byType[r.docType || 'receipt'] = (byType[r.docType || 'receipt'] || 0) + 1;
  const plan = {
    user: wanted,
    companies: businesses.map((b) => b.name),
    receipts: receipts.length,
    byType,
    alreadyInTarget: Boolean(clash),
  };
  if (!apply) return { applied: false, plan };

  const put = async (name, docs) => {
    for (const doc of docs) await target.collection(name).replaceOne({ _id: doc._id }, doc, { upsert: true });
  };
  await put('users', [user]);
  await put('businesses', businesses);
  await put('receipts', receipts);

  const check = {
    users: await target.collection('users').countDocuments({ _id: user._id }),
    businesses: ids.length ? await target.collection('businesses').countDocuments({ _id: { $in: ids } }) : 0,
    receipts: ids.length ? await target.collection('receipts').countDocuments({ business: { $in: ids } }) : 0,
  };
  const ok = check.users === 1 && check.businesses === businesses.length && check.receipts >= receipts.length;
  if (!ok) throw new Error(`The copy did not match what was expected: ${JSON.stringify(check)}`);
  return { applied: true, plan, check };
}
