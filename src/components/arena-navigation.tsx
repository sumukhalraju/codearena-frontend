"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const groups = [
  ["Play", [["Dashboard","/dashboard"],["Quick match","/play/quick"],["Create lobby","/lobby/new"],["Join lobby","/lobby/join"]]],
  ["Record", [["Leaderboard","/leaderboard"],["Match history","/me/history"]]],
] as const;

export function ArenaNavigation() {
  const path = usePathname();
  const [expanded,setExpanded] = useState(false);
  return <aside className="arena-rail">
    <div className="arena-brand-row"><Link href="/dashboard" className="arena-brand"><b aria-hidden="true">/ /</b>CodeArena</Link>
      <button type="button" aria-controls="arena-navigation" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded ? "Close" : "Menu"}</button></div>
    <nav id="arena-navigation" aria-label="Workspace" className={expanded ? "expanded" : ""}>
    {groups.map(([group,items])=><section key={group}><h2>{group}</h2><ul>{items.map(([title,href])=><li key={href}><Link href={href} onClick={()=>setExpanded(false)} aria-current={href===path ? "page" : undefined}>{title}</Link></li>)}</ul></section>)}
    </nav></aside>;
}