import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-20"><h1>That page does not exist</h1><p className="mt-4">The address may be mistyped.</p><Link className="btn mt-6" href="/">Go to the home page</Link></div>;
}
