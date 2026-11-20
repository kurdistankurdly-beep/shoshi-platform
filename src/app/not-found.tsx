import Link from "next/link";
export default function NotFound() {
  return (
    <div className="gridbg rails grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-7xl font-black text-teal">404</h1>
        <p className="mt-2 text-lg font-bold text-orange">This page does not exist.</p>
        <Link href="/" className="btn-d mt-6">Go home</Link>
      </div>
    </div>
  );
}
