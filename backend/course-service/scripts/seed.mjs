import mongoose from 'mongoose';
process.loadEnvFile(); // needs Node 22

const instructorId = process.env.SEED_INSTRUCTOR_ID ?? 'seed-instructor';
const courses = [
  { title: 'Web Development with Next.js', category: 'Programming', lessons: 24, price: 450, color: 'teal',
    description: 'Build a full-stack web app: pages, data fetching and real-time features with Next.js and NestJS services.' },
  { title: 'Microservices with NestJS', category: 'Programming', lessons: 18, price: 500, color: 'amber',
    description: 'Design and build independent NestJS services that talk to each other.' },
  { title: 'Databases with MongoDB', category: 'Data', lessons: 14, price: 350, color: 'violet',
    description: 'Model, query and index data with MongoDB.' },
  { title: 'Intro to Machine Learning', category: 'Data', lessons: 20, price: 600, color: 'teal',
    description: 'The core ideas of machine learning, step by step.' },
  { title: 'Web Security Basics', category: 'Security', lessons: 12, price: 400, color: 'coral',
    description: 'The common web attacks and how to defend against them.' },
  { title: 'UX Design Fundamentals', category: 'Design', lessons: 16, price: 380, color: 'amber',
    description: 'Research, wireframes and usability for beginners.' },
];

await mongoose.connect(process.env.MONGO_URI);
const col = mongoose.connection.collection('courses');
for (const c of courses) {
  await col.updateOne(
    { title: c.title },
    { $set: { ...c, instructorId }, $setOnInsert: { createdAt: new Date() }, $currentDate: { updatedAt: true } },
    { upsert: true },
  );
}
console.log(await col.find().project({ title: 1 }).toArray()); // copy these _id values for the team
await mongoose.disconnect();