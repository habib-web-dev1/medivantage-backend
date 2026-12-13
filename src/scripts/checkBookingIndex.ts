import mongoose from "mongoose";

// Read only. Do not initialize models or create indexes during a release check.
async function inspect() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("Missing database configuration");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 12000 });
  const appointments = mongoose.connection.collection("appointments");
  const indexes = await appointments.indexes();
  const statuses = ["pending", "confirmed"];
  const indexed = indexes.some(index => {
    const included = index.partialFilterExpression?.status?.$in;
    return index.unique && Object.keys(index.key).length === 2 &&
      index.key.doctor === 1 && index.key.appointmentDate === 1 &&
      Array.isArray(included) && statuses.every(status => included.includes(status));
  });
  const conflicts = await appointments.aggregate([
    { $match: { status: { $in: statuses } } },
    { $group: { _id: { doctor: "$doctor", date: "$appointmentDate" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $count: "total" },
  ], { maxTimeMS: 10000 }).toArray();
  const duplicateSlots = conflicts[0]?.total ?? 0;
  console.log(JSON.stringify({ indexed, duplicateSlots }));
  if (!indexed || duplicateSlots) process.exitCode = 1;
}
inspect().catch(() => {
  console.error("Unable to check appointment index with this environment.");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
