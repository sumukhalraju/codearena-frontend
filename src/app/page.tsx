"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {useAuth} from "@/features/auth/auth-context";
import {LANGUAGES,ROUND_TYPES} from "@/lib/labels";

export default function HomePage(){
  const {status}=useAuth();
  const router=useRouter();
  const [choice,setChoice]=useState<number|null>(null);
  useEffect(()=>{if(status==="authenticated")router.replace("/dashboard")},[status,router]);
  const answers=[3,6,10];
  return <div className="arena-home min-h-screen">
    <header className="border-b"><nav aria-label="Main navigation" className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10"><Link href="/" className="text-xl font-bold tracking-tight">CodeArena<span aria-hidden="true" className="ml-1 text-emerald-700">//</span></Link><Link className="rounded border border-slate-400 px-4 py-2 font-semibold hover:bg-slate-50" href="/login">Log in</Link></nav></header>
    <main className="mx-auto max-w-7xl px-5 md:px-10">
      <section className="grid items-center gap-10 py-12 md:grid-cols-12 md:py-20 xl:gap-16">
        <div className="md:col-span-6"><h1 className="text-5xl font-semibold leading-none sm:text-6xl xl:text-8xl">One opponent.<br/><span className="text-emerald-800">Four rounds.</span></h1><p className="my-6 max-w-md text-lg leading-7 text-slate-600">Read, debug and fix code against the clock. Queue for a match or challenge a friend in a private lobby.</p>
          <Link href="/signup" className="inline-flex items-center gap-4 rounded-md px-5 py-3 font-semibold">Create an account <span aria-hidden="true">→</span></Link>
          <ul aria-label="Supported languages" className="mt-6 flex flex-wrap gap-2">{LANGUAGES.map(item=><li key={item.id} className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs">{item.label}</li>)}</ul></div>
        <section aria-labelledby="sample-title" className="min-w-0 overflow-hidden border bg-white md:col-span-6"><div className="flex justify-between px-6 py-4 font-mono text-xs"><span>Practice round</span><span>Python</span></div><div className="p-6">
          <h2 id="sample-title" className="text-2xl font-semibold tracking-tight">Predict the output</h2>
          <pre className="my-4 overflow-auto rounded-md p-5 text-base leading-7"><code>{'total = 0\nfor n in range(1, 4):\n    total += n\nprint(total)'}</code></pre>
          <div role="group" aria-label="Possible outputs" className="grid grid-cols-3 gap-2">{answers.map(n=><button key={n} type="button" aria-pressed={choice===n} onClick={()=>setChoice(n)} className="rounded border border-slate-400 font-mono hover:border-emerald-800">{n}</button>)}</div><p aria-live="polite" className="mt-4 min-h-10 text-sm text-slate-600">{choice===null?"Choose the value that gets printed.":choice===6?"Correct. The loop adds 1 + 2 + 3.":"Try again. The range stops before 4."}</p></div></section>
      </section>
      <section aria-labelledby="format" className="border-t border-slate-300 py-8"><h2 id="format" className="mb-5 text-2xl font-semibold tracking-tight">Match format</h2><ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{ROUND_TYPES.map((round,i)=><li key={round.id}><span className="font-mono text-xs text-emerald-800">Round {i+1}</span><h3 className="mt-2 font-semibold">{round.label}</h3></li>)}</ol></section>
    </main></div>;
}