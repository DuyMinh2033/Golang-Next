import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h1 className="text-4xl font-bold mb-4">404 - NotFound</h1>
      <p className="mb-6">The page you are looking for was not found</p>
      <Link href="/login" className="btn">
        Login
      </Link>
    </div>
  );
}
