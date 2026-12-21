import 'dotenv/config';
import mongoose from 'mongoose';
try {
  if (!process.env.MONGODB_URI) throw Error();
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'movietime',
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 10000,
  });
  for (const name of ['users', 'bookings', 'shows']) {
    const col = mongoose.connection.db.collection(name);
    const fields = await col
      .aggregate([
        { $limit: 50 },
        { $project: { pairs: { $objectToArray: '$$ROOT' } } },
        { $unwind: '$pairs' },
        {
          $group: {
            _id: '$pairs.k',
            types: { $addToSet: { $type: '$pairs.v' } },
          },
        },
      ])
      .toArray();
    console.log(
      name,
      fields,
      (await col.indexes()).map(({ key, unique }) => ({ key, unique })),
    );
  }
} catch {
  console.error('Check MONGODB_URI, Atlas access and collection names.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
