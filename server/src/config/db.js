import mongoose from 'mongoose';

export const connectDB = async () => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(process.env.MONGO_URI);
  if (process.env.NODE_ENV !== 'test') {
    console.log('MongoDB connected');
  }
};
