import Link from "next/link";

// Lessons are for signed-in students. The platform has one sign-in page; this just sends people there.
export default function TokenForm({ message }: { message?: string }) {
  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <h1 className="font-heading text-3xl font-bold">Sign in to see the lessons</h1>
      {message && <p className="mt-2 text-coral">{message}</p>}
      <Link href="/sign-in?next=/lessons" className="mt-6 inline-block rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark">
        Sign in
      </Link>
    </main>
  );
}
