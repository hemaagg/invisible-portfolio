"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap py-20"><h1>This page hit a problem</h1><p className="mt-4 max-w-xl">Your figures have not been deleted. Try loading the page again.</p><button className="btn mt-6" onClick={reset}>Try again</button></div>;
}
