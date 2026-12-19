import mongoose from "mongoose";
export async function connect(uri: string) {
  if (!uri) throw Error("Missing MONGODB_URI");
  await mongoose.connect(uri, {
    dbName: "movietime",
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 10000,
  });
}
