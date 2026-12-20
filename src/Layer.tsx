import Parking from './parking-reference';
import aioMagtubaImage from './assets/aio-magtuba.png';
import jameelahNoolImage from './assets/jameelah-nool.png';
import jamesClaudePlazaImage from './assets/james-claude-plaza.png';
import lovelyPadaoangImage from './assets/lovely-padaoang.png';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  createInitialPegs,
  getOptimalHanoiMoveCount,
  isValidHanoiMove,
  solveTowerOfHanoi,
} from './algorithms/towerOfHanoi';
import type { HanoiMove } from './algorithms/towerOfHanoi';

type Notice = { text: string; error?: boolean };
type TreeNode = { value: string | number; left: TreeNode | null; right: TreeNode | null };
type TraversalOrder = 'in' | 'pre' | 'post';
type TraversalRow = { node: TreeNode; depth: number };
type PendingTreeNode = [TreeNode | null, number, boolean];
type TreeResult = {
  root: TreeNode | null;
  values: Record<TraversalOrder, Array<string | number>>;
};
type ExitStep = { cars: number[]; event: 'Exit' | 'Re-enter'; detail: string };
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { accent?: boolean };
type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  onEnter?: () => void;
};
type BulkFieldProps = Pick<FieldProps, 'label' | 'value' | 'onChange' | 'placeholder'>;

const positiveInteger = (raw: string) => {
  const value = Number(raw);
  return /^\d+$/.test(raw.trim()) && Number.isSafeInteger(value) && value > 0 ? value : null;
};

function Button({children, accent = false, ...props}: ButtonProps) {
  return <button type="button" className={'dsa-button' + (accent ? ' accent' : '')} {...props}>{children}</button>;
}

function Feedback({notice, fallback = ''}: { notice: Notice | null; fallback?: string }) {
  return <p role="status" className={'dsa-feedback' + (notice?.error ? ' error' : '')}>{notice?.text || fallback}</p>;
}

function QuickStart({steps, onLoadExample, exampleLabel = 'Load example', disabled = false}: { steps: string[]; onLoadExample: () => void; exampleLabel?: string; disabled?: boolean }) {
  return (
    <section className="dsa-quick-start" aria-label="How to use this simulation">
      <div>
        <h2>HOW TO USE</h2>
        <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </div>
      <Button accent disabled={disabled} onClick={onLoadExample}>{exampleLabel}</Button>
    </section>
  );
}

function Field({label, value, onChange, placeholder, inputMode, onEnter}: FieldProps) {
  return <label className="dsa-form-row">
    <span className="dsa-label">{label}</span>
    <input className="dsa-input" value={value} placeholder={placeholder} inputMode={inputMode}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onEnter ? (event) => { if (event.key === 'Enter') { event.preventDefault(); onEnter(); } } : undefined} />
  </label>;
}

function BulkField({label, value, onChange, placeholder}: BulkFieldProps) {
  const id = useId();
  return <>
    <label className="dsa-label" htmlFor={id}>{label}</label>
    <textarea id={id} className="dsa-bulk" rows={1} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
  </>;
}

function parkingExitSteps(cars: number[], target: number, isStack: boolean): ExitStep[] {
  const index = cars.indexOf(target);
  const temporarilyOut = isStack ? [...cars].reverse() : cars.slice(0, index);
  let parked = [...cars];
  const leaving = isStack ? temporarilyOut : [...temporarilyOut, target];
  const steps: ExitStep[] = leaving.map((car): ExitStep => {
    parked = isStack ? parked.slice(0, -1) : parked.slice(1);
    return {cars:parked, event:'Exit', detail:'Car #' + car + (car === target ? ' left the lot' : ' moved out temporarily')};
  });
  const returning = isStack ? temporarilyOut.filter((car) => car !== target).reverse() : temporarilyOut;
  for (const car of returning) {
    parked = [...parked, car];
    steps.push({cars:parked, event:'Re-enter', detail:'Car #' + car + ' returned'});
  }
  return steps;
}


const styles = "\n@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Noto+Serif+Gujarati:wght@500;700&display=swap');\n.dsa { --paper:#f3eee3; --panel:#d9d9d9; --navy:#293152; --accent:#d9541e; --dark:#444; color:#111; width:100%; min-height:100%; font:500 18px/1.4 'Noto Serif Gujarati',Arial,sans-serif; }\n.dsa *, .dsa *::before, .dsa *::after { box-sizing:border-box; }\n.dsa button, .dsa input, .dsa textarea { font:inherit; }\n.dsa h2, .dsa h3, .dsa p { margin:0; }\n.dsa .dsa-label, .dsa .dsa-button, .dsa .dsa-events li strong, .dsa .dsa-peg-label { font:400 24px/1.15 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.045em; }\n.dsa .dsa-label { display:block; color:var(--navy); }\n.dsa .dsa-button { min-height:44px; min-width:154px; padding:7px 14px; border:1px solid transparent; border-radius:15px; color:var(--paper); background:var(--navy); cursor:pointer; white-space:nowrap; }\n.dsa .dsa-button.accent { background:var(--accent); color:#111; }\n.dsa .dsa-button:disabled { border-color:var(--dark); background:var(--panel); color:var(--dark); cursor:default; }\n.dsa :is(button,input,textarea):focus-visible { outline:3px solid var(--accent); outline-offset:3px; }\n.dsa .dsa-actions { display:flex; flex-wrap:wrap; gap:14px; align-items:center; }\n.dsa .dsa-input, .dsa .dsa-value, .dsa .dsa-bulk { min-width:0; width:100%; padding:6px 12px; border:1px solid var(--navy); border-radius:10px; background:var(--paper); color:#111; }\n.dsa .dsa-input, .dsa .dsa-value { height:42px; }\n.dsa .dsa-value { display:flex; align-items:center; }\n.dsa .dsa-bulk { resize:vertical; min-height:52px; max-height:144px; border-color:var(--accent); }\n.dsa .dsa-feedback { min-height:30px; overflow-wrap:anywhere; }\n.dsa .dsa-feedback.error { color:#9a2d0c; font-weight:700; }\n.dsa .dsa-monitor { min-width:0; }\n.dsa .dsa-monitor h2, .dsa .dsa-log h2 { font-size:25px; font-weight:700; }\n.dsa .dsa-monitor h2 { margin-bottom:12px; text-align:center; }\n.dsa .dsa-control, .dsa .dsa-log { display:grid; gap:10px; background:var(--dark); color:var(--paper); border-radius:15px; padding:16px; }\n.dsa .dsa-control .dsa-actions { justify-content:center; }\n.dsa .dsa-control .dsa-feedback { font-size:16px; }\n.dsa .dsa-control .dsa-feedback.error { color:#ffd1ba; }\n.dsa .dsa-monitor-row { display:grid; align-items:center; grid-template-columns:minmax(115px,1fr) minmax(100px,210px); gap:12px; font-size:22px; font-weight:700; }\n.dsa .dsa-monitor-row :is(input,output) { font-size:18px; font-weight:500; }\n.dsa .dsa-log { grid-template-rows:36px minmax(0,1fr); min-height:0; }\n.dsa .dsa-log-title { display:flex; justify-content:space-between; align-items:center; }\n.dsa .dsa-log-title .dsa-label { color:var(--paper); }\n.dsa .dsa-events { overflow:auto; margin:0; padding:10px; list-style:none; border-radius:11px; background:var(--panel); color:#111; }\n.dsa .dsa-events li { display:grid; grid-template-columns:88px minmax(0,1fr); align-items:start; padding:3px 0; font-size:17px; }\n.dsa .dsa-events li strong { color:var(--navy); font-size:19px; }\n.dsa .dsa-stack { display:grid; grid-template-columns:minmax(0,571fr) clamp(14px,3.68vw,53px) 2px clamp(16px,6.87vw,99px) minmax(0,496fr); align-items:start; padding:18px 8.89% 0 6.32%; }\n.dsa .dsa-stack .dsa-lane-divider { grid-column:3; align-self:stretch; margin:28px 0 58px; background:var(--accent); }\n.dsa .dsa-stack .dsa-parking-controls { grid-column:5; padding-top:8px; }\n.dsa .dsa-stack .dsa-log { height:330px; margin-top:21px; }\n.dsa .dsa-queue { padding:25px 2.15% 0; }\n.dsa .dsa-queue .dsa-parking-controls { margin:42px 8.7% 0; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); align-items:start; gap:clamp(20px,7.56vw,109px); }\n.dsa .dsa-queue .dsa-log { height:340px; }\n.dsa .dsa-workspace { display:grid; align-items:start; }\n.dsa .dsa-tree { padding:51px 4.17% 0 5.35%; grid-template-columns:minmax(0,496fr) minmax(0,781fr); gap:26px; }\n.dsa .dsa-search { margin:25px 4.58% 0 6.53%; padding:35px 44px; grid-template-columns:minmax(0,460fr) minmax(0,671fr); gap:56px; min-height:665px; border-radius:15px; background:var(--panel); }\n.dsa .dsa-hanoi { padding:98px 4.17% 0 5.21%; grid-template-columns:minmax(0,496fr) minmax(0,781fr); gap:28px; }\n.dsa .dsa-panel { background:var(--panel); border-radius:15px; padding:26px; min-width:0; }\n.dsa .dsa-tree .dsa-panel { min-height:641px; }\n.dsa .dsa-form { display:grid; gap:11px; align-content:start; min-width:0; }\n.dsa .dsa-form-row { display:grid; grid-template-columns:minmax(120px,180px) minmax(90px,210px); gap:14px; align-items:center; }\n.dsa .dsa-form-row span { background:var(--navy); color:var(--paper); padding:7px 10px; min-height:42px; display:flex; align-items:center; }\n.dsa .dsa-help { font-size:17px; color:var(--dark); }\n.dsa .dsa-rule { width:100%; height:2px; border:0; margin:0; background:var(--accent); }\n.dsa .dsa-results { display:grid; gap:29px; align-content:start; }\n.dsa .dsa-diagram { position:relative; overflow:auto; display:grid; place-items:center; width:100%; height:480px; border:1px solid var(--navy); }\n.dsa .dsa-graph { position:relative; margin:auto; min-width:100%; min-height:100%; }\n.dsa .dsa-graph svg { position:absolute; inset:0; }\n.dsa .dsa-graph-node { display:flex; justify-content:center; align-items:center; position:absolute; transform:translate(-50%,-50%); width:90px; height:46px; padding:5px; background:var(--navy); border-radius:12px; color:white; text-align:center; overflow:hidden; }\n.dsa .dsa-graph-node span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }\n.dsa .dsa-traversals { display:grid; grid-template-columns:repeat(var(--outputs,1),minmax(0,1fr)); border:1px solid var(--accent); min-height:86px; }\n.dsa .dsa-traversals div { padding:10px 12px; min-width:0; }\n.dsa .dsa-traversals div + div { border-left:1px solid var(--accent); }\n.dsa .dsa-traversals strong { font-size:17px; }\n.dsa .dsa-traversals p { margin-top:3px; overflow-wrap:anywhere; max-height:90px; overflow:auto; }\n.dsa .dsa-hanoi .dsa-form { margin-top:14px; min-height:523px; }\n.dsa .dsa-hanoi .dsa-title-bar { padding:9px; text-align:center; color:var(--paper); background:#000; }\n.dsa .dsa-hanoi .dsa-rule { background:var(--paper); }\n.dsa .dsa-stats { border-radius:15px; background:var(--paper); padding:10px 14px; min-height:102px; }\n.dsa .dsa-hanoi-board { min-height:568px; padding:39px 29px 30px; }\n.dsa .dsa-pegs-wrap { border:1px solid var(--navy); min-height:494px; padding:30px 18px 24px; text-align:center; }\n.dsa .dsa-pegs { display:grid; grid-template-columns:repeat(var(--peg-count),minmax(0,1fr)); align-items:end; gap:12px; height:319px; }\n.dsa .dsa-peg { position:relative; min-height:263px; min-width:0; width:100%; border:2px solid transparent; border-radius:8px; color:var(--navy); padding:0; background:transparent; cursor:pointer; }\n.dsa .dsa-peg:disabled { cursor:default; }\n.dsa .dsa-stem { width:4px; height:205px; position:absolute; bottom:39px; left:50%; transform:translateX(-50%); background:var(--navy); }\n.dsa .dsa-base { position:absolute; width:78%; max-width:164px; bottom:35px; height:4px; left:50%; transform:translateX(-50%); background:var(--navy); }\n.dsa .dsa-disks { position:absolute; bottom:39px; left:4%; width:92%; display:flex; flex-direction:column-reverse; align-items:center; gap:2px; }\n.dsa .dsa-disk { display:grid; place-items:center; max-width:150px; line-height:1; font-size:15px; color:white; background:var(--navy); border-radius:7px; }\n.dsa .dsa-disk.active { background:var(--accent); color:#111; }\n.dsa .dsa-peg-label { position:absolute; bottom:2px; width:100%; left:0; font-size:21px; }\n.dsa .dsa-pegs-wrap .dsa-feedback { margin-top:19px; }\n@media(max-width:900px) {\n  .dsa .dsa-stack,.dsa .dsa-queue .dsa-parking-controls,.dsa .dsa-workspace { display:flex; flex-direction:column; gap:20px; padding-left:16px; padding-right:16px; margin-left:0; margin-right:0; }\n  .dsa .dsa-stack > *,.dsa .dsa-queue .dsa-parking-controls > *,.dsa .dsa-workspace > * { width:100%; }\n  .dsa .dsa-stack .dsa-lane-divider { display:none; }\n}\n";

const shellStyles = `
  .dsa { display:flex; flex:1; flex-direction:column; width:100%; min-height:100vh; background:var(--paper); text-align:left; }
  .dsa-case-study { width:100%; min-width:0; }
  .dsa-case-study .dsa-tree { padding-top:20px; }
  .dsa-case-study .dsa-search { margin-top:0; }
  .dsa-case-study .dsa-hanoi { padding-top:20px; }
  .dsa :is(button,input,textarea,select):focus-visible { outline:3px solid var(--accent); outline-offset:3px; }
  .dsa .dsa-diagram:focus-visible { outline:3px solid var(--accent); outline-offset:3px; }
  .dsa .dsa-graph-node.is-active { z-index:1; background:var(--accent); color:#111; box-shadow:0 0 0 4px rgba(217,84,30,.28); }
  .dsa {
    background-color:#e9e7df;
    background-image:
      repeating-linear-gradient(60deg,transparent 0 89px,rgba(41,49,82,.04) 90px 91px,transparent 92px 180px),
      repeating-linear-gradient(-60deg,transparent 0 89px,rgba(41,49,82,.04) 90px 91px,transparent 92px 180px),
      repeating-linear-gradient(0deg,transparent 0 77px,rgba(41,49,82,.032) 78px 79px,transparent 80px 156px),
      radial-gradient(ellipse at 12% 8%,rgba(137,190,218,.22),transparent 42%),
      radial-gradient(ellipse at 88% 18%,rgba(174,158,211,.18),transparent 42%),
      radial-gradient(ellipse at 72% 88%,rgba(217,84,30,.05),transparent 40%),
      linear-gradient(135deg,#efece4 0%,#e7edf0 50%,#ebe7f0 100%);
  }
  .dsa select { font:inherit; }
  .dsa .dsa-peg[aria-pressed='true'] { border-color:var(--accent); background:rgba(255,255,255,.55); }
  .dsa .dsa-peg.shake { animation:dsa-shake .36s ease-in-out; }
  .dsa .dsa-disk { max-width:100%; }
  .dsa .dsa-disk.active { color:#fff; box-shadow:0 0 0 3px var(--accent); }
  .dsa .dsa-disk[draggable='true'] { cursor:grab; }
  .dsa .dsa-disk[draggable='true']:active { cursor:grabbing; }
  .dsa .dsa-stats p { display:flex; justify-content:space-between; gap:8px; padding:4px 0; font-size:14px; }
  .dsa .dsa-stats p strong { font-variant-numeric:tabular-nums; }
  @keyframes dsa-shake { 25% { transform:translateX(-5px); } 75% { transform:translateX(5px); } }
  .dsa .dsa-button { box-shadow:0 4px 0 #182039,0 6px 10px rgba(0,0,0,.16); transition:transform .16s ease, box-shadow .16s ease, filter .16s ease; }
  .dsa .dsa-button.accent { box-shadow:0 4px 0 #963a15,0 6px 10px rgba(0,0,0,.16); }
  .dsa .dsa-button:not(:disabled):hover { transform:translateY(-1px); box-shadow:0 5px 0 #182039,0 9px 14px rgba(0,0,0,.2); }
  .dsa .dsa-button.accent:not(:disabled):hover { box-shadow:0 5px 0 #963a15,0 9px 14px rgba(0,0,0,.2); }
  .dsa .dsa-button:not(:disabled):active { transform:translateY(2px); box-shadow:0 1px 0 #182039,0 3px 6px rgba(0,0,0,.16); }
  .dsa .dsa-button.accent:not(:disabled):active { box-shadow:0 1px 0 #963a15,0 3px 6px rgba(0,0,0,.16); }
  .dsa .dsa-button:disabled { box-shadow:none; transform:none; }
  .dsa-app-nav { position:sticky; top:0; z-index:20; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px clamp(12px,2vw,24px); background:#111; color:var(--paper); }
  .dsa-app-nav-links { display:flex; flex:1; align-items:center; justify-content:center; gap:clamp(20px,3vw,44px); min-width:0; overflow-x:auto; scrollbar-width:none; }
  .dsa-app-nav-links button { flex:none; border:0; padding:5px 8px; color:inherit; background:none; font:600 clamp(13px,1.1vw,17px)/1.2 'Noto Serif Gujarati',Georgia,serif; letter-spacing:.045em; text-decoration:none; white-space:nowrap; cursor:pointer; }
  .dsa-app-nav-links button[aria-current='page'] { color:#ff895c; }
  .dsa-mobile-nav-toggle { display:none; align-items:center; gap:10px; min-height:44px; padding:7px 10px; border:1px solid rgba(243,238,227,.24); border-radius:7px; color:var(--paper); background:#111; font:600 14px/1 'Noto Serif Gujarati',Georgia,serif; cursor:pointer; }
  .dsa-mobile-nav-icon { display:grid; gap:4px; width:19px; }
  .dsa-mobile-nav-icon span { display:block; height:2px; border-radius:2px; background:currentColor; }
  .dsa-header-menu-return { flex:none; min-height:44px; padding:8px 13px; border:1px solid rgba(217,84,30,.52); border-radius:7px; color:var(--paper); background:var(--navy); font:600 12px/1.2 'Noto Serif Gujarati',Georgia,serif; letter-spacing:.04em; cursor:pointer; box-shadow:0 2px 0 #202741,0 4px 8px rgba(0,0,0,.14); transition:transform .16s ease,box-shadow .16s ease,background .16s ease,border-color .16s ease; }
  .dsa-header-menu-return:hover { transform:translateY(-1px); border-color:rgba(217,84,30,.8); background:#333d61; box-shadow:0 3px 0 #202741,0 6px 10px rgba(0,0,0,.18); }
  .dsa-header-menu-return:active { transform:translateY(1px); box-shadow:0 1px 0 #202741,0 2px 5px rgba(0,0,0,.14); }
  .dsa-below-header-actions { display:flex; justify-content:flex-end; padding:12px clamp(16px,4vw,58px) 0; }
  .dsa-page { flex:1; width:100%; max-width:none; margin:0; padding:28px clamp(16px,4vw,58px) 48px; }
  .dsa-page-heading { margin:0 0 22px; }
  .dsa-page-kicker { color:var(--navy); font:400 19px/1.1 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.08em; }
  .dsa-page-heading h1 { margin:8px 0 4px; color:#111; font:400 clamp(34px,4vw,52px)/1 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.015em; }
  .dsa-page-heading p { max-width:68ch; font:500 16px/1.5 'Noto Serif Gujarati',Arial,sans-serif; color:var(--dark); }
  .dsa-page-study-meta { margin-top:9px; color:var(--navy); font:700 13px/1.4 'Noto Serif Gujarati',Arial,sans-serif; }
  .dsa .dsa-input { height:44px; }
  .dsa-quick-start { display:flex; align-items:center; justify-content:space-between; gap:18px; margin:0 0 18px; padding:14px 18px; border-left:4px solid var(--accent); border-radius:10px; background:rgba(41,49,82,.08); }
  .dsa-quick-start h2 { margin:0 0 7px; color:var(--navy); font:400 19px/1 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.06em; }
  .dsa-quick-start ol { display:flex; flex-wrap:wrap; gap:5px 24px; margin:0; padding-left:20px; color:#282828; font:500 15px/1.45 'Noto Serif Gujarati',Arial,sans-serif; }
  .dsa-quick-start li { padding-left:2px; }
  .dsa-quick-start .dsa-button { min-width:150px; }
  .dsa-home { display:flex; flex:1; flex-direction:column; width:100%; max-width:none; margin:0; padding:clamp(30px,5vw,72px) clamp(18px,4.2vw,60px); }
  .dsa-home-hero { padding:0 0 clamp(32px,4vw,58px); border-radius:0; background:transparent; text-align:center; }
  .dsa-home-hero .dsa-page-kicker { display:none; }
  .dsa-home-hero h1 { max-width:1000px; margin:16px auto 0; color:#111; font:400 clamp(32px,4.6vw,72px)/1.05 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.045em; text-shadow:2px 3px 0 rgba(0,0,0,.14); }
  .dsa-home-hero h2 { margin:10px auto 20px; color:var(--accent); font:400 clamp(29px,3.8vw,60px)/1.05 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.035em; text-shadow:1px 2px 0 rgba(0,0,0,.12); }
  .dsa-home-hero p { max-width:70ch; margin:0 auto 28px; color:#111; font-size:clamp(15px,1.25vw,19px); line-height:1.55; }
  .dsa-home-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:clamp(18px,6vw,90px); transform:translateX(-clamp(0px,3vw,40px)); }
  .dsa-home-cta { position:relative; min-height:clamp(62px,6vw,82px); min-width:min(300px,100%); padding:clamp(10px,1.5vw,16px) clamp(28px,3vw,40px); border:1px solid rgba(255,255,255,.28); border-radius:7px; color:white; background:var(--accent); font:700 clamp(20px,2vw,28px)/1.2 'Noto Serif Gujarati',Georgia,serif; text-decoration:none; text-shadow:0 1px 1px rgba(0,0,0,.28); cursor:pointer; box-shadow:0 5px 0 #963a15,0 10px 18px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.24); transition:transform .18s ease, box-shadow .18s ease, filter .18s ease; }
  .dsa-home-cta::before, .dsa-home-cta::after { content:''; position:absolute; top:16px; bottom:16px; width:2px; background:rgba(255,255,255,.82); }
  .dsa-home-cta::before { left:18px; }
  .dsa-home-cta::after { right:18px; }
  .dsa-home-cta.secondary { background:#111; box-shadow:0 5px 0 #050505,0 10px 18px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.18); }
  .dsa-home-cta:hover { filter:brightness(1.06); transform:translateY(-2px); box-shadow:0 7px 0 #963a15,0 14px 22px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.28); }
  .dsa-home-cta.secondary:hover { box-shadow:0 7px 0 #050505,0 14px 22px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.22); }
  .dsa-home-cta:active { transform:translateY(3px); filter:brightness(.97); box-shadow:0 2px 0 #963a15,0 4px 8px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.18); }
  .dsa-home-cta.secondary:active { box-shadow:0 2px 0 #050505,0 4px 8px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.14); }
  .dsa-home-modules { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:clamp(14px,3vw,36px); margin-top:0; }
  .dsa-home-card { min-height:clamp(165px,17vw,205px); display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-start; gap:clamp(9px,1.1vw,13px); padding:clamp(16px,2vw,24px); border:2px solid var(--accent); border-radius:13px; background:#111; color:var(--paper); text-align:left; cursor:pointer; box-shadow:0 4px 0 #050505,0 7px 12px rgba(0,0,0,.16); transition:transform .18s ease, box-shadow .18s ease; }
  .dsa-home-card:hover { transform:translateY(-3px); box-shadow:0 6px 0 #050505,0 12px 20px rgba(0,0,0,.24); }
  .dsa-home-card:active { transform:translateY(2px); box-shadow:0 1px 0 #050505,0 3px 6px rgba(0,0,0,.18); }
  .dsa-home-card span { color:#ff895c; font:400 clamp(13px,1.1vw,16px)/1 'Bebas Neue','Arial Narrow',sans-serif; letter-spacing:.08em; }
  .dsa-home-card strong { color:white; font:400 clamp(21px,1.8vw,27px)/1 'Bebas Neue','Arial Narrow',sans-serif; }
  .dsa-home-card small { color:var(--paper); font-size:clamp(13px,1vw,15px); line-height:1.45; }
  .dsa-menu-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:30px; }
  .dsa-menu-item { min-height:310px; display:grid; grid-template-rows:126px 28px 60px 1fr auto; gap:12px; padding:20px; border:1px solid #6f321c; border-radius:12px; background:#111; color:var(--paper); text-align:left; cursor:pointer; transform:translateY(-2px); box-shadow:0 7px 0 #873511,0 13px 20px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.1); transition:transform .16s ease, box-shadow .16s ease, background .16s ease; }
  .dsa-menu-item:hover { background:#1b1b1b; transform:translateY(-6px); box-shadow:0 11px 0 #873511,0 19px 26px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.14); }
  .dsa-menu-item:active { transform:translateY(3px); box-shadow:0 1px 0 #873511,0 4px 8px rgba(0,0,0,.2); }
  .dsa-menu-item span { align-self:start; justify-self:start; padding:7px 13px; border-radius:10px; color:#111; background:var(--accent); font:400 20px/1 'Bebas Neue','Arial Narrow',sans-serif; }
  .dsa-menu-item strong { color:#f2763d; font:700 26px/1.1 'Noto Serif Gujarati',Georgia,serif; }
  .dsa-menu-item small { color:var(--paper); font:500 16px/1.4 'Noto Serif Gujarati',Georgia,serif; }
  .dsa-menu-learning { color:#e7e1d6; font:600 13px/1.4 'Noto Serif Gujarati',Arial,sans-serif; font-style:normal; }
  .dsa-menu-symbol { display:grid; place-items:center; min-width:0; overflow:hidden; border-radius:9px; }
  .dsa-menu-symbol svg { display:block; width:100%; height:100%; max-width:240px; }
  .dsa-menu-symbol[data-mode='stack'] { background:#f4df9b; }
  .dsa-menu-symbol[data-mode='queue'] { background:#d8eaf0; }
  .dsa-menu-symbol[data-mode='tree'] { background:#dfe6f3; }
  .dsa-menu-symbol[data-mode='search'] { background:#f3dfe7; }
  .dsa-menu-symbol[data-mode='hanoi'] { background:#f0d7d0; }
  .dsa-menu-symbol[data-mode='members'] { background:#e2e8f0; }
  .dsa-menu-item:hover .dsa-menu-symbol { filter:saturate(1.08); }
  .dsa-team-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:18px; margin-top:30px; align-items:stretch; }
  .dsa-team-card { display:flex; min-height:450px; height:100%; flex-direction:column; align-items:center; justify-content:flex-start; padding:16px 20px 22px; border-radius:14px; background:var(--panel); text-align:center; }
  .dsa-team-photo-wrap { position:relative; width:min(100%,260px); height:320px; margin:8px auto 16px; overflow:hidden; background:#fff; }
  .dsa-team-photo { display:block; width:100%; height:100%; margin:0; border:2px solid var(--navy); border-radius:8px; object-fit:cover; object-position:center 18%; }
  .dsa-team-photo-wrap.is-cool::after { position:absolute; inset:2px; content:''; background:rgba(95,150,205,.2); mix-blend-mode:soft-light; pointer-events:none; }
  .dsa-team-card span { display:block; width:100%; margin:0 0 8px; color:var(--accent); font:400 18px/1 'Bebas Neue','Arial Narrow',sans-serif; }
  .dsa-team-card h2 { width:100%; margin:0 0 12px; color:var(--navy); font:400 25px/1.1 'Bebas Neue','Arial Narrow',sans-serif; }
  .dsa-team-card p { width:100%; color:var(--dark); font-size:15px; }
  .dsa-team-card-pup-id { position:relative; overflow:hidden; padding:0 18px 18px; border:2px solid var(--navy); border-radius:12px; background:linear-gradient(145deg,var(--paper) 0%,#fffdf7 62%,#e9e7df 100%); }
  .dsa-team-id-header { display:flex; align-items:center; justify-content:center; gap:10px; width:calc(100% + 36px); min-height:70px; margin:0 -18px 14px; padding:10px 14px; border-bottom:4px solid var(--accent); color:var(--paper); background:var(--navy); }
  .dsa-team-id-label { color:var(--paper); font:700 22px/1 Arial,sans-serif; letter-spacing:.14em; }
  .dsa-team-card-pup-id .dsa-team-photo-wrap { width:190px; height:220px; margin:4px auto 15px; }
  .dsa-team-card-pup-id .dsa-team-photo { border:2px solid var(--navy); border-radius:4px; object-position:center 16%; }
  .dsa-team-card-pup-id h2 { margin-bottom:6px; color:var(--navy); font:700 22px/1.12 Arial,sans-serif; letter-spacing:.02em; }
  .dsa-team-card-pup-id p { color:var(--dark); font:600 13px/1.35 Arial,sans-serif; }
  .dsa-team-id-footer { width:100%; margin-top:auto; border-top:1px solid var(--accent); }
  @media(max-width:900px) { .dsa-home-modules { grid-template-columns:repeat(2,minmax(0,1fr)); } .dsa-team-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .dsa-app-nav { justify-content:flex-start; } .dsa-app-nav-links { justify-content:flex-start; gap:clamp(18px,3vw,28px); } }
  @media(max-width:560px) { .dsa-home-actions { transform:none; } .dsa-home-modules,.dsa-menu-grid { grid-template-columns:1fr; } .dsa-home-cta { min-width:100%; min-height:70px; } }
  @media(max-width:900px) {
    .dsa-app-nav { position:sticky; justify-content:flex-start; }
    .dsa-mobile-nav-toggle { display:inline-flex; }
    .dsa-app-nav-links { display:none; position:absolute; top:100%; left:0; right:0; z-index:21; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; padding:10px 12px 14px; overflow:visible; border-top:1px solid rgba(243,238,227,.16); background:#111; box-shadow:0 8px 14px rgba(0,0,0,.24); }
    .dsa-app-nav-links.is-open { display:grid; }
    .dsa-app-nav-links button { min-height:44px; padding:9px 12px; font-size:15px; text-align:left; }
  }
  @media(max-width:900px) {
    .dsa-page { padding-inline:16px; }
    .dsa .dsa-stack,.dsa .dsa-queue .dsa-parking-controls,.dsa .dsa-workspace { display:flex; flex-direction:column; gap:20px; padding-left:16px; padding-right:16px; margin-left:0; margin-right:0; }
    .dsa .dsa-stack > *,.dsa .dsa-queue .dsa-parking-controls > *,.dsa .dsa-workspace > * { width:100%; min-width:0; }
    .dsa .dsa-stack .dsa-lane-divider { display:none; }
    .dsa .dsa-search { margin-inline:0; margin-top:16px; padding:20px; }
    .dsa .dsa-form-row { grid-template-columns:minmax(110px,0.9fr) minmax(100px,1fr); }
    .dsa .dsa-monitor-row { grid-template-columns:minmax(0,1fr) minmax(100px,48%); }
    .dsa .dsa-diagram { height:clamp(360px,70vw,480px); }
    .dsa .dsa-hanoi-board { min-height:0; }
    .dsa .dsa-pegs-wrap { min-height:420px; }
  }
  @media(max-width:1080px) {
    .dsa-home-modules { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .dsa-home-actions { transform:none; }
    .dsa-page { padding-inline:clamp(16px,3vw,32px); }
    .dsa .dsa-stack,.dsa .dsa-queue .dsa-parking-controls,.dsa .dsa-workspace { display:flex; flex-direction:column; gap:20px; padding-inline:clamp(16px,3vw,32px); margin-inline:0; }
    .dsa .dsa-stack > *,.dsa .dsa-queue .dsa-parking-controls > *,.dsa .dsa-workspace > * { width:100%; min-width:0; }
    .dsa .dsa-stack .dsa-lane-divider { display:none; }
    .dsa .dsa-tree { padding-top:24px; }
    .dsa .dsa-tree .dsa-panel { min-height:0; }
    .dsa .dsa-search { min-height:0; margin:16px 0 0; padding:24px; gap:20px; }
    .dsa .dsa-hanoi { padding-top:24px; }
    .dsa .dsa-hanoi .dsa-form,.dsa .dsa-hanoi-board,.dsa .dsa-pegs-wrap { min-height:0; }
  }
  @media(max-width:560px) {
    .dsa-app-nav { gap:8px; padding-inline:10px; }
    .dsa-team-grid { grid-template-columns:1fr; }
    .dsa-header-menu-return { min-height:44px; padding:8px 10px; font-size:12px; }
    .dsa-quick-start { align-items:stretch; flex-direction:column; padding:13px; }
    .dsa-quick-start ol { display:grid; gap:5px; }
    .dsa-quick-start .dsa-button { width:100%; }
    .dsa-home-modules,.dsa-menu-grid { grid-template-columns:1fr; }
    .dsa-home-actions { transform:none; }
    .dsa-page { padding:20px 12px 32px; }
    .dsa-page-heading h1 { font-size:clamp(29px,10vw,38px); }
    .dsa-page-heading p { font-size:15px; }
    .dsa .dsa-panel { padding:16px; }
    .dsa .dsa-form-row,.dsa .dsa-monitor-row { grid-template-columns:1fr; }
    .dsa .dsa-actions .dsa-button { width:100%; min-width:0; }
    .dsa .dsa-search { padding:16px; min-height:0; }
    .dsa .dsa-diagram { height:clamp(300px,82vw,420px); }
    .dsa .dsa-log { height:280px; }
    .dsa .dsa-events li { grid-template-columns:72px minmax(0,1fr); }
    .dsa .dsa-pegs-wrap { padding-inline:8px; min-height:380px; }
    .dsa .dsa-pegs { gap:5px; height:270px; }
    .dsa .dsa-peg { min-height:220px; }
    .dsa .dsa-stem { height:180px; }
    .dsa .dsa-disk { max-width:100%; font-size:12px; }
    .dsa .dsa-hanoi .dsa-form { min-height:0; }
  }
`;

const STUDIES = [
  { mode: 'stack', number: '1', navLabel: 'STACK', label: 'STACK LIFO LOGIC', title: 'Parking Lot (Stack - Up to 10 Slots)', description: 'Stack LIFO parking with a temporary holding bay and live activity log.', concept: 'STACK · LIFO', complexity: 'Top push / pop: O(1); interior exit: O(n)' },
  { mode: 'queue', number: '2', navLabel: 'QUEUE', label: 'QUEUE FIFO LOGIC', title: 'Parking Lot (Queue - Up to 10 Slots)', description: 'Queue FIFO parking with a holding lane and live activity log.', concept: 'QUEUE · FIFO', complexity: 'Enqueue / dequeue: O(1); interior exit: O(n)' },
  { mode: 'tree', number: '3', navLabel: 'TREE', label: 'BINARY TREE TRAVERSAL', title: 'Binary Tree & Traversals Maker', description: 'Build a tree and see in-order, pre-order, and post-order traversals.', concept: 'BINARY TREE · TRAVERSALS', complexity: 'Visit every node: O(n)' },
  { mode: 'search', number: '4', navLabel: 'SEARCH', label: 'BINARY SEARCH TREE', title: 'Binary Search Tree Construction', description: 'Enter numeric values and inspect the resulting search tree.', concept: 'BINARY SEARCH TREE', complexity: 'Search: average O(log n), worst O(n)' },
  { mode: 'hanoi', number: '5', navLabel: 'HANOI', label: 'RECURSIVE PUZZLE', title: 'Tower of Hanoi Interactive Solver', description: 'Move disks across three to five pegs and solve the puzzle.', concept: 'RECURSION · DIVIDE AND CONQUER', complexity: '3 pegs: 2ⁿ − 1 moves' },
];

function HomePage({ onSelect }: { onSelect: (mode: string) => void }) {
  return (
    <main className="dsa-home">
      <section className="dsa-home-hero">
        <h1>DATA STRUCTURES &amp; ALGORITHMS</h1>
        <h2>CASE STUDIES</h2>
        <p>An intuitive web application designed to demonstrate Stacks (LIFO), Queues (FIFO), Binary Tree traversals, Binary Search Trees, and the classic Tower of Hanoi.</p>
        <div className="dsa-home-actions">
          <button type="button" className="dsa-home-cta" onClick={() => onSelect('menu')}>EXPLORE MENU<br />&amp; CASE STUDIES</button>
          <button type="button" className="dsa-home-cta secondary" onClick={() => onSelect('members')}>MEET<br />MEMBERS</button>
        </div>
      </section>
      <section className="dsa-home-modules" aria-label="Quick launch case studies">
        {[
          { title: 'PARKING LOT', description: 'Stack LIFO and queue FIFO parking with a live activity log.', mode: 'stack' },
          { title: 'BINARY TREE', description: 'Build a tree and see in-order, pre-order, and post-order traversals.', mode: 'tree' },
          { title: 'BINARY SEARCH TREE', description: 'Build a tree and trace searches through its numeric values.', mode: 'search' },
          { title: 'TOWER OF HANOI', description: 'Move disks across three to five pegs and solve the puzzle.', mode: 'hanoi' },
        ].map((item, index) => (
            <button
              type="button"
              key={item.mode}
              className="dsa-home-card"
              onClick={() => onSelect(item.mode)}
            >
              <span>CASE STUDY 0{index + 1}</span>
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </button>
          ))}
      </section>
    </main>
  );
}

function StudySymbol({mode}: {mode: string}) {
  return (
    <div className="dsa-menu-symbol" data-mode={mode} aria-hidden="true">
      <svg viewBox="0 0 220 126" fill="none">
        {mode === 'stack' && (
          <g fill="#548da4" stroke="#293152" strokeWidth="3">
            <rect x="76" y="12" width="68" height="17" rx="8" />
            <rect x="62" y="35" width="96" height="17" rx="8" />
            <rect x="48" y="58" width="124" height="17" rx="8" />
            <rect x="34" y="81" width="152" height="17" rx="8" />
          </g>
        )}
        {mode === 'queue' && (
          <>
            <path d="M24 64H185" stroke="#68849a" strokeWidth="6" strokeLinecap="round" />
            <g stroke="#293152" strokeWidth="3">
              <rect x="20" y="43" width="38" height="40" rx="9" fill="#e1a34b" />
              <rect x="68" y="43" width="38" height="40" rx="9" fill="#548da4" />
              <rect x="116" y="43" width="38" height="40" rx="9" fill="#548da4" />
            </g>
            <path d="M170 49L187 64L170 79" stroke="#d9541e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {(mode === 'tree' || mode === 'search') && (
          <>
            <g stroke="#6588a2" strokeWidth="5" strokeLinecap="round">
              <path d="M110 25L58 65M110 25L162 65M58 65L34 103M58 65L82 103M162 65L138 103M162 65L186 103" />
            </g>
            {mode === 'search' && (
              <path d="M110 25L162 65L138 103" stroke="#d9541e" strokeWidth="6" strokeLinecap="round" />
            )}
            <g stroke={mode === 'search' ? '#4d7f9a' : '#d9541e'} strokeWidth="5">
              <circle cx="110" cy="24" r="13" fill="#f3eee3" />
              <circle cx="58" cy="65" r="13" fill="#f3eee3" />
              <circle cx="162" cy="65" r="13" fill={mode === 'search' ? '#f2c85b' : '#f3eee3'} />
              <circle cx="34" cy="103" r="11" fill="#f3eee3" />
              <circle cx="82" cy="103" r="11" fill="#f3eee3" />
              <circle cx="138" cy="103" r="11" fill={mode === 'search' ? '#f2c85b' : '#f3eee3'} />
              <circle cx="186" cy="103" r="11" fill="#f3eee3" />
            </g>
          </>
        )}
        {mode === 'hanoi' && (
          <g fill="#f2c85b" stroke="#c6813b" strokeWidth="3">
            <rect x="91" y="19" width="38" height="15" rx="7" />
            <rect x="75" y="41" width="70" height="15" rx="7" />
            <rect x="57" y="63" width="106" height="15" rx="7" />
            <rect x="39" y="85" width="142" height="15" rx="7" />
          </g>
        )}
        {mode === 'members' && (
          <g stroke="#293152" strokeWidth="4" strokeLinejoin="round">
            <path d="M18 108C20 87 34 74 53 74c15 0 27 9 32 23v11Z" fill="#548da4" />
            <path d="M135 97c5-14 17-23 32-23 19 0 33 13 35 34h-67Z" fill="#548da4" />
            <path d="M67 112c2-27 17-43 43-43s41 16 43 43Z" fill="#d9541e" />
            <circle cx="53" cy="51" r="13" fill="#f3eee3" />
            <circle cx="167" cy="51" r="13" fill="#f3eee3" />
            <circle cx="110" cy="34" r="15" fill="#f3eee3" />
          </g>
        )}
      </svg>
    </div>
  );
}

function MenuPage({ onSelect }: { onSelect: (mode: string) => void }) {
  const menuStudies = [
    { mode: 'stack', kicker: 'STACK (LIFO)', title: 'PARKING LOT (STACK)', description: 'Park cars through one opening and follow every exit and return in the live log.' },
    { mode: 'search', kicker: 'BINARY SEARCH TREE', title: 'BINARY SEARCH TREE', description: 'Build a search tree, trace a lookup, and view its sorted output.' },
    { mode: 'queue', kicker: 'QUEUE (FIFO)', title: 'PARKING LOT (QUEUE)', description: 'Watch the queue advance and follow each physical entry or exit.' },
    { mode: 'hanoi', kicker: 'RECURSION', title: 'TOWER OF HANOI', description: 'Play the disk-moving puzzle or watch the solver move disks across the pegs.' },
    { mode: 'tree', kicker: 'BINARY TREE', title: 'CUSTOM BINARY TREE', description: 'Set node positions or mark them empty, then inspect all three traversals.' },
    { mode: 'members', kicker: 'TEAM', title: 'BEHIND THE SCENE', description: 'Meet the contributors behind this data structures and algorithms project.' },
  ];
  return (
    <main className="dsa-page">
      <header className="dsa-page-heading">
        <h1>Case Studies Menu</h1>
        <p>Select a case study to open its interactive simulation.</p>
      </header>
      <section className="dsa-menu-grid" aria-label="Case studies menu">
        {menuStudies.map((item) => {
          const study = STUDIES.find((entry) => entry.mode === item.mode);
          return (
             <button type="button" className="dsa-menu-item" key={item.mode} onClick={() => onSelect(item.mode)}>
               <StudySymbol mode={item.mode} />
               <span>{item.kicker}</span><strong>{item.title}</strong><small>{item.description}</small>
               {study && <em className="dsa-menu-learning">{study.concept} · {study.complexity}</em>}
             </button>
          );
        })}
      </section>
    </main>
  );
}

function MembersPage() {
  const team = [
    { name: 'NOOL, JAMEELAH ZARRINA', role: 'UI/UX Designer · Frontend Developer', image: jameelahNoolImage },
    { name: 'PLAZA, JAMES CLAUDE', role: 'Algorithm Engineer · Stack & Queue', image: jamesClaudePlazaImage },
    { name: 'MAGTUBA, AIO', role: 'Algorithm Engineer · Trees & Hanoi', image: aioMagtubaImage },
    { name: 'PADAOANG, LOVELY', role: 'Frontend-Backend Integration · QA', image: lovelyPadaoangImage },
  ];
  return (
    <main className="dsa-page">
      <header className="dsa-page-heading">
        <h1>Project Team Members</h1>
        <p>Meet the team behind the design, algorithms, and interactive visualizations.</p>
      </header>
      <section className="dsa-team-grid" aria-label="Project team">
        {team.map((member, index) => (
          <article className={'dsa-team-card' + (member.image ? ' dsa-team-card-pup-id' : '')} key={member.name}>
            {member.image && (
              <div className="dsa-team-id-header">
                <strong className="dsa-team-id-label">MEMBER #{String(index + 1).padStart(2, '0')}</strong>
              </div>
            )}
            {!member.image && <span>MEMBER #{String(index + 1).padStart(2, '0')}</span>}
            {member.image && (
              <div className="dsa-team-photo-wrap is-cool">
                <img className="dsa-team-photo" src={member.image} alt={member.name} />
              </div>
            )}
            <h2>{member.name}</h2>
            <p>{member.role}</p>
            {member.image && <div className="dsa-team-id-footer" aria-hidden="true" />}
          </article>
        ))}
      </section>
    </main>
  );
}

function walkTree(root: TreeNode | null, order: TraversalOrder): TraversalRow[] {
  const pending: PendingTreeNode[] = [[root,0,false]];
  const result: TraversalRow[] = [];
  while (pending.length) {
    const next = pending.pop();
    if (!next) continue;
    const [node, depth, emit] = next;
    if (!node) continue;
    if (emit) { result.push({node,depth}); continue; }
    const left: PendingTreeNode = [node.left,depth + 1,false];
    const right: PendingTreeNode = [node.right,depth + 1,false];
    const self: PendingTreeNode = [node,depth,true];
    if (order === 'pre') pending.push(right,left,self);
    else if (order === 'post') pending.push(self,right,left);
    else pending.push(right,self,left);
  }
  return result;
}

function TreeDiagram({root, generated, activeNode = null}: { root: TreeNode | null; generated: boolean; activeNode?: TreeNode | null }) {
  if (!root) return <div className="dsa-diagram" role="img" aria-label={generated ? 'The generated tree is empty.' : 'Tree diagram. Generate a tree to display it.'}><p className="dsa-help">{generated ? 'The tree is empty.' : 'Your tree will appear here.'}</p></div>;
  const ordered = walkTree(root,'in');
  const width = Math.max(600,ordered.length * 100);
  const depth = ordered.reduce((max,row) => Math.max(max,row.depth),0);
  const height = Math.max(450,110 + depth * 94);
  const positions = new Map<TreeNode,{x:number;y:number}>(ordered.map(({node,depth}, index) => [node,{x:(index + 0.5) * width / ordered.length,y:58 + depth * 94}]));
  return <div className="dsa-diagram" role="img" style={{display:'block'}} tabIndex={0} aria-label={`Tree diagram with ${ordered.length} nodes${activeNode ? `; current step highlights ${activeNode.value}` : ''}.`}>
    <div className="dsa-graph" style={{width,height,minWidth:0,minHeight:0}}>
      <svg width={width} height={height} aria-hidden="true">
        {ordered.flatMap(({node}, index) => [node.left,node.right].map((child, side) => {
          if (!child) return null;
          const from = positions.get(node), to = positions.get(child);
          if (!from || !to) return null;
          return <line key={index + '-' + side} x1={from.x} y1={from.y + 21} x2={to.x} y2={to.y - 21} stroke="#293152" strokeWidth="2" />;
        }))}
      </svg>
      {ordered.map(({node}, index) => {
        const point = positions.get(node);
        if (!point) return null;
        const {x,y} = point;
        return <div className={'dsa-graph-node' + (activeNode === node ? ' is-active' : '')} key={index} style={{left:x,top:y}} title={String(node.value)}><span>{node.value}</span></div>;
      })}
    </div>
  </div>;
}

function TreeResults({result, search = false, activeNode = null}: { result: TreeResult | null; search?: boolean; activeNode?: TreeNode | null }) {
  const outputs: Array<[string, TraversalOrder]> = search ? [['Sorted in-order output','in']] : [['In-order','in'],['Pre-order','pre'],['Post-order','post']];
  return <div className={'dsa-results' + (search ? '' : ' dsa-panel')}>
    <TreeDiagram root={result?.root ?? null} generated={!!result} activeNode={activeNode} />
    <div className="dsa-traversals" style={{'--outputs':outputs.length} as React.CSSProperties & {'--outputs': number}} aria-live="polite">
      {outputs.map(([name,order]) => <div key={order}><strong>{name.toUpperCase()}</strong>
        <p>{!result ? 'Generate a tree to see this traversal.' : result.values[order].length ? result.values[order].join(', ') : 'Empty tree'}</p></div>)}
    </div>
  </div>;
}

function resultFor(root: TreeNode | null): TreeResult {
  const values = Object.fromEntries((['in','pre','post'] as TraversalOrder[]).map((order) => [order,walkTree(root,order).map(({node}) => node.value)])) as TreeResult['values'];
  return {root,values};
}

function BinaryTree() {
  const [countText,setCount] = useState('');
  const [positionText,setPosition] = useState('');
  const [value,setValue] = useState('');
  const [bulk,setBulk] = useState('');
  const [slots,setSlots] = useState<Map<number,string | null>>(() => new Map());
  const [result,setResult] = useState<TreeResult | null>(null);
  const [notice,setNotice] = useState<Notice | null>(null);
  const [walkOrder,setWalkOrder] = useState<TraversalOrder>('in');
  const [walkIndex,setWalkIndex] = useState(0);
  const count = positiveInteger(countText);
  const position = positiveInteger(positionText);
  const positionValid = position !== null && count !== null && position <= count;
  const canGenerate = count !== null && slots.size === count;
  const traversalRows = result?.root ? walkTree(result.root,walkOrder) : [];
  const activeWalkRow = traversalRows[walkIndex - 1] ?? null;
  const show = (text: string,error = false) => setNotice({text,error});
  function changeCount(input: string) {
    if (positiveInteger(input) !== count) { setSlots(new Map()); setResult(null); setPosition(''); setWalkIndex(0); }
    setCount(input);
    setNotice(input.trim() && !positiveInteger(input) ? {text:'Enter a positive whole number of positions.',error:true} : null);
  }
  function save(empty: boolean) {
    if (position === null || count === null || position > count) return show('Choose a position from 1 to ' + (count || 'the node count') + '.',true);
    if (!empty && !value.trim()) return show('Enter a label or mark this position empty.',true);
    setSlots((old) => new Map(old).set(position,empty ? null : value));
    setResult(null);
    setWalkIndex(0);
    show('Position ' + position + (empty ? ' marked empty.' : ' saved.'));
  }
  function applyList() {
    let values: unknown;
    try { values = JSON.parse(bulk); } catch { return show('Enter a JSON array of labels and nulls.',true); }
    if (!Array.isArray(values)) return show('Enter a JSON array of labels and nulls.',true);
    if (values.length !== count) return show('Expected ' + count + ' positions. Received ' + values.length + '.',true);
    if (values.some((entry) => entry !== null && !(typeof entry === 'string' && entry.trim()) && !Number.isFinite(entry))) {
      return show('Use a label or null at each position.',true);
    }
    const nextSlots = new Map<number,string | null>();
    values.forEach((entry: unknown, index: number) => nextSlots.set(index + 1,entry === null ? null : String(entry)));
    setSlots(nextSlots);
    setResult(null);
    setWalkIndex(0);
    show('Set ' + count + ' positions. Generate the tree to view traversals.');
  }
  function generate() {
    if (!canGenerate) return;
    const nodes = new Map<number,TreeNode>();
    for (const [index,label] of slots) {
      if (label !== null) nodes.set(index,{value:label,left:null,right:null});
    }
    for (const [index,node] of nodes) {
      const parent = Math.floor(index / 2);
      if (index > 1 && !nodes.has(parent)) return show('Position ' + index + ' needs a value in position ' + parent + '.',true);
      node.left = nodes.get(index * 2) ?? null;
      node.right = nodes.get(index * 2 + 1) ?? null;
    }
    setResult(resultFor(nodes.get(1) ?? null));
    setWalkIndex(0);
    show('Tree generated.');
  }
  function loadExample() {
    const values = ['A','B','C','D','E','F','G'];
    const nextSlots = new Map<number,string | null>();
    const nodes = new Map<number,TreeNode>();
    values.forEach((entry,index) => {
      nextSlots.set(index + 1,entry);
      nodes.set(index + 1,{value:entry,left:null,right:null});
    });
    for (const [index,node] of nodes) {
      node.left = nodes.get(index * 2) ?? null;
      node.right = nodes.get(index * 2 + 1) ?? null;
    }
    setCount('7');
    setPosition('');
    setValue('');
    setBulk(JSON.stringify(values));
    setSlots(nextSlots);
    setResult(resultFor(nodes.get(1) ?? null));
    setWalkOrder('in');
    setWalkIndex(0);
    show('Loaded a balanced 7-node example. Choose an order and step through its visits.');
  }
  function stepTraversal() {
    if (!traversalRows.length) return show('Generate a non-empty tree before stepping through a traversal.',true);
    if (walkIndex >= traversalRows.length) {
      setWalkIndex(0);
      return show('Walkthrough restarted. Press Next traversal step to begin again.');
    }
    const nextIndex = walkIndex + 1;
    const row = traversalRows[nextIndex - 1];
    setWalkIndex(nextIndex);
    if (!row) return;
    show(`Step ${nextIndex} of ${traversalRows.length}: visit ${row.node.value} at depth ${row.depth}.`);
  }
  return <div className="dsa-case-study">
    <QuickStart
      steps={['Set the number of positions.', 'Add labels or apply a level-order list.', 'Generate the tree, then step through a traversal.']}
      onLoadExample={loadExample}
      exampleLabel="Load tree example"
    />
    <div className="dsa-workspace dsa-tree">
    <div className="dsa-form dsa-panel">
      <Field label="Node count" value={countText} onChange={changeCount} placeholder="e.g. 5" inputMode="numeric" />
      <p className="dsa-help">Count empty positions. Root is position 1.<br />For position n, its children are 2n and 2n + 1.</p>
      <Field label="Position" value={positionText} onChange={(raw) => { const index = positiveInteger(raw); setPosition(raw); setValue(index === null ? '' : slots.get(index) || ''); setNotice(null); }} placeholder="e.g. 1" inputMode="numeric" />
      <Field label="Node label" value={value} onChange={setValue} placeholder="e.g. A + B" onEnter={() => save(false)} />
      <div className="dsa-actions"><Button disabled={!positionValid || !value.trim()} onClick={() => save(false)}>Save node</Button><Button disabled={!positionValid} onClick={() => save(true)}>Mark empty</Button></div>
      <hr className="dsa-rule" />
      <BulkField label="Bulk nodes" value={bulk} onChange={setBulk} placeholder={'["A + B", "7", "C", null, "E"]'} />
      <div className="dsa-actions"><Button disabled={!count || !bulk.trim()} onClick={applyList}>Apply list</Button></div>
      <p className="dsa-help">{count ? slots.size + ' of ' + count + ' positions configured' : 'Set the node count to start.'}</p>
      <div className="dsa-actions"><Button disabled={!canGenerate} onClick={generate}>Generate</Button></div>
      <label className="dsa-form-row"><span className="dsa-label">Traversal order</span><select className="dsa-input" value={walkOrder} onChange={(event) => { const order = event.target.value; if (order === 'in' || order === 'pre' || order === 'post') { setWalkOrder(order); setWalkIndex(0); } }}><option value="in">In-order</option><option value="pre">Pre-order</option><option value="post">Post-order</option></select></label>
      <div className="dsa-actions"><Button disabled={!result?.root} onClick={stepTraversal}>{walkIndex >= traversalRows.length && traversalRows.length ? 'Restart walkthrough' : 'Next traversal step'}</Button></div>
      {notice && <Feedback notice={notice} />}
    </div>
    <TreeResults result={result} activeNode={activeWalkRow?.node} />
    </div>
  </div>;
}

function numericValue(raw: string): number | null {
  const value = Number(raw);
  const valid = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim());
  return valid && Number.isFinite(value) ? value : null;
}

function searchTreeFromNumbers(numbers: number[]): TreeResult | null {
  const first = numbers[0];
  if (first === undefined) return null;
  const root: TreeNode = {value:first,left:null,right:null};
  for (const value of numbers.slice(1)) {
    let node = root;
    for (;;) {
      const side = value < Number(node.value) ? 'left' : 'right';
      if (!node[side]) { node[side] = {value,left:null,right:null}; break; }
      node = node[side];
    }
  }
  return resultFor(root);
}

function SearchTree() {
  const [countText,setCount] = useState('');
  const [number,setNumber] = useState('');
  const [bulk,setBulk] = useState('');
  const [searchText,setSearchText] = useState('');
  const [numbers,setNumbers] = useState<number[]>([]);
  const [result,setResult] = useState<TreeResult | null>(null);
  const [notice,setNotice] = useState<Notice | null>(null);
  const [searchPath,setSearchPath] = useState<TreeNode[]>([]);
  const [searchStep,setSearchStep] = useState(0);
  const count = positiveInteger(countText);
  const show = (text: string,error = false) => setNotice({text,error});
  const canGenerate = count !== null && numbers.length === count;
  function updateCount(input: string) {
    if (positiveInteger(input) !== count) { setNumbers([]); setResult(null); setSearchPath([]); setSearchStep(0); }
    setCount(input);
    setNotice(input.trim() && !positiveInteger(input) ? {text:'Enter a positive whole node count.',error:true} : null);
  }
  function insert() {
    if (!count || numbers.length >= count) return;
    const value = numericValue(number);
    if (value === null) return show('Enter a finite whole number or decimal.',true);
    setNumbers([...numbers,value]);
    setResult(null);
    setSearchPath([]);
    setSearchStep(0);
    setNumber('');
    show('Added ' + value + '.');
  }
  function applyList() {
    if (!count) return;
    const parts = bulk.split(',');
    if (parts.some((part) => !part.trim())) return show('Enter a number between commas.',true);
    const parsed: Array<number | null> = parts.flatMap((part) => part.trim().split(/\s+/)).map(numericValue);
    if (parsed.some((value) => value === null)) return show('Enter finite numbers only.',true);
    const next = parsed.filter((value): value is number => value !== null);
    if (next.length !== count) return show('Expected ' + count + ' values. Received ' + next.length + '.',true);
    setNumbers(next);
    setResult(null);
    setSearchPath([]);
    setSearchStep(0);
    show('Loaded ' + count + ' values.');
  }
  function generate() {
    if (!canGenerate) return;
    setResult(searchTreeFromNumbers(numbers));
    setSearchPath([]);
    setSearchStep(0);
    show('Search tree generated.');
  }
  function loadExample() {
    const exampleNumbers = [8,3,10,1,6,14,4];
    setCount(String(exampleNumbers.length));
    setNumber('');
    setBulk(exampleNumbers.join(', '));
    setSearchText('6');
    setNumbers(exampleNumbers);
    setResult(searchTreeFromNumbers(exampleNumbers));
    setSearchPath([]);
    setSearchStep(0);
    show('Loaded a 7-value BST example. Search for 6 to follow the comparisons.');
  }
  function beginSearch() {
    if (!result?.root) return show('Generate a search tree before looking up a value.',true);
    const target = numericValue(searchText);
    if (target === null) return show('Enter a finite number to search for.',true);
    const path: TreeNode[] = [];
    let current: TreeNode | null = result.root;
    while (current) {
      path.push(current);
      if (target === Number(current.value)) break;
      current = target < Number(current.value) ? current.left : current.right;
    }
    setSearchPath(path);
    setSearchStep(0);
    show(`Search started for ${target}. Press Next comparison to follow the path.`);
  }
  function nextComparison() {
    const node = searchPath[searchStep];
    const target = numericValue(searchText);
    if (!node || target === null) return;
    const nextStep = searchStep + 1;
    const nodeValue = Number(node.value);
    setSearchStep(nextStep);
    if (target === nodeValue) return show(`Step ${nextStep} of ${searchPath.length}: ${target} matches node ${nodeValue}. Value found.`);
    const direction = target < nodeValue ? 'left' : 'right';
    const nextNode = direction === 'left' ? node.left : node.right;
    show(nextNode
      ? `Step ${nextStep} of ${searchPath.length}: ${target} ${direction === 'left' ? '<' : '>'} ${nodeValue}; continue ${direction}.`
      : `Step ${nextStep} of ${searchPath.length}: ${target} ${direction === 'left' ? '<' : '>'} ${nodeValue}; the ${direction} branch is empty, so the value is not in this tree.`);
  }
  return <div className="dsa-case-study">
    <QuickStart
      steps={['Enter the node count and values.', 'Generate the BST from your values.', 'Search for a number and reveal each comparison.']}
      onLoadExample={loadExample}
      exampleLabel="Load BST example"
    />
    <div className="dsa-workspace dsa-search">
    <div className="dsa-form">
      <Field label="Node count" value={countText} onChange={updateCount} placeholder="e.g. 5" inputMode="numeric" />
      <p className="dsa-help">Enter exactly that many numbers.</p>
      <Field label="Input value" value={number} onChange={setNumber} placeholder="e.g. 8" inputMode="decimal" onEnter={insert} />
      <div className="dsa-actions"><Button disabled={!count || !number.trim() || numbers.length >= count} onClick={insert}>Insert</Button></div>
      <hr className="dsa-rule" />
      <BulkField label="Input bulk values" value={bulk} onChange={setBulk} placeholder="e.g. 8, 3, 10, 1, 6" />
      <div className="dsa-actions"><Button disabled={!count || !bulk.trim()} onClick={applyList}>Apply list</Button></div>
      <p className="dsa-help">{count ? numbers.length + ' of ' + count + ' values entered' : 'Set the node count to start.'}</p>
      {numbers.length > 0 && <p className="dsa-help" style={{maxHeight:80,overflow:'auto',overflowWrap:'anywhere'}}>{numbers.join(', ')}</p>}
      <div className="dsa-actions"><Button disabled={!canGenerate} onClick={generate}>Generate</Button></div>
      <hr className="dsa-rule" />
      <Field label="Search value" value={searchText} onChange={(raw) => { setSearchText(raw); setSearchPath([]); setSearchStep(0); setNotice(null); }} placeholder="e.g. 6" inputMode="decimal" onEnter={beginSearch} />
      <div className="dsa-actions"><Button disabled={!result?.root || !searchText.trim()} onClick={beginSearch}>Start search</Button><Button disabled={!searchPath.length || searchStep >= searchPath.length} onClick={nextComparison}>Next comparison</Button></div>
      {notice && <Feedback notice={notice} />}
    </div>
    <TreeResults result={result} search activeNode={searchPath[searchStep - 1] ?? null} />
    </div>
  </div>;
}

const pegLabel = (index: number) => String.fromCharCode(65 + index);
const diskColors = ['#e63946','#c75100','#9a6700','#2b7a3d','#007f7b','#1565c0','#6a1b9a','#c2185b'];

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

function Hanoi() {
  const [diskText,setDiskText] = useState('4');
  const [pegText,setPegText] = useState('3');
  const [diskCount,setDiskCount] = useState(4);
  const [pegCount,setPegCount] = useState(3);
  const [board,setBoard] = useState<number[][]>(() => createInitialPegs(4,3));
  const [source,setSource] = useState<number | null>(null);
  const [dragFromPeg,setDragFromPeg] = useState<number | null>(null);
  const [shakePeg,setShakePeg] = useState<number | null>(null);
  const [moves,setMoves] = useState(0);
  const [elapsedSeconds,setElapsedSeconds] = useState(0);
  const [timerActive,setTimerActive] = useState(false);
  const [solving,setSolving] = useState(false);
  const [paused,setPaused] = useState(false);
  const [speedMs,setSpeedMs] = useState(420);
  const [notice,setNotice] = useState<Notice | null>(null);
  const autoMovesRef = useRef<HanoiMove[]>([]);
  const autoIndexRef = useRef(0);
  const shakeTimer = useRef<number | null>(null);
  const goal = pegCount - 1;
  const won = board[goal]?.length === diskCount;
  const optimalMoves = useMemo(() => getOptimalHanoiMoveCount(diskCount,pegCount),[diskCount,pegCount]);
  const show = (text: string,error = false) => setNotice({text,error});
  useEffect(() => {
    if (!timerActive || won) return;
    const timer = window.setInterval(() => setElapsedSeconds((seconds) => seconds + 1),1000);
    return () => window.clearInterval(timer);
  },[timerActive,won]);
  useEffect(() => {
    if (!solving || paused) return;
    const timer = window.setTimeout(() => {
      const index = autoIndexRef.current;
      const move = autoMovesRef.current[index];
      if (!move) {
        setSolving(false);
        setTimerActive(false);
        return;
      }
      setBoard((current) => {
        const next = current.map((stack) => [...stack]);
        const sourceStack = next[move.from];
        const targetStack = next[move.to];
        const disk = sourceStack?.pop();
        if (disk !== undefined && targetStack) targetStack.push(disk);
        return next;
      });
      setMoves((count) => count + 1);
      autoIndexRef.current = index + 1;
      setSource(index + 1 >= autoMovesRef.current.length ? null : move.to);
      show(`Auto-solve step ${index + 1} of ${autoMovesRef.current.length}: move disk ${move.disk} from Peg ${pegLabel(move.from)} to Peg ${pegLabel(move.to)}.`);
      if (index + 1 >= autoMovesRef.current.length) {
        setSolving(false);
        setTimerActive(false);
      }
    },speedMs);
    return () => window.clearTimeout(timer);
  },[solving,paused,moves,speedMs]);
  useEffect(() => () => {
    if (shakeTimer.current !== null) window.clearTimeout(shakeTimer.current);
  },[]);
  function resetGame(nextDisks = diskCount,nextPegs = pegCount) {
    setDiskText(String(nextDisks));
    setPegText(String(nextPegs));
    setDiskCount(nextDisks);
    setPegCount(nextPegs);
    setBoard(createInitialPegs(nextDisks,nextPegs));
    setSource(null);
    setDragFromPeg(null);
    setShakePeg(null);
    setNotice(null);
    setSolving(false);
    setPaused(false);
    autoMovesRef.current = [];
    autoIndexRef.current = 0;
    setMoves(0);
    setElapsedSeconds(0);
    setTimerActive(false);
  }
  function triggerShake(peg: number,message: string) {
    setShakePeg(peg);
    show(message,true);
    if (shakeTimer.current !== null) window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => setShakePeg((current) => current === peg ? null : current),360);
  }
  function attemptMove(fromPeg: number,toPeg: number) {
    if (solving || won) return;
    const check = isValidHanoiMove(board,fromPeg,toPeg);
    if (!check.valid) {
      triggerShake(toPeg,check.reason ?? 'Illegal move.');
      setSource(null);
      return;
    }
    const next = board.map((stack) => [...stack]);
    const sourceStack = next[fromPeg];
    const targetStack = next[toPeg];
    const disk = sourceStack?.pop();
    if (disk === undefined || !targetStack) return;
    targetStack.push(disk);
    setBoard(next);
    setMoves((count) => count + 1);
    setSource(null);
    show(`Moved disk ${disk} from Peg ${pegLabel(fromPeg)} to Peg ${pegLabel(toPeg)}.`);
    if (!timerActive) setTimerActive(true);
  }
  function pick(peg: number) {
    if (solving || won) return;
    if (source === null) {
      if (!board[peg]?.length) return show('Peg ' + pegLabel(peg) + ' is empty. Select a peg with a disk.',true);
      setSource(peg);
      return show('Peg ' + pegLabel(peg) + ' selected. Choose a destination.');
    }
    if (source === peg) { setSource(null); setNotice(null); return; }
    attemptMove(source,peg);
  }
  function handleAutoSolve() {
    if (solving) { setPaused((current) => !current); return; }
    setBoard(createInitialPegs(diskCount,pegCount));
    setSource(null);
    setNotice(null);
    setMoves(0);
    setElapsedSeconds(0);
    setTimerActive(true);
    autoMovesRef.current = solveTowerOfHanoi(diskCount,pegCount);
    autoIndexRef.current = 0;
    setPaused(false);
    setSolving(true);
  }
  function loadExample() {
    if (solving) return;
    resetGame(4,3);
    show('Loaded a 4-disk, 3-peg example. Move the top disk, never place a larger disk on a smaller one, and finish on Peg C.');
  }
  const diskHeight = Math.min(24,Math.floor(194 / diskCount) - 2);
  const phase = won ? 'Solved' : solving ? (paused ? 'Auto-solve paused' : 'Auto-solve in progress') : 'Ready to play';
  return <div className="dsa-case-study">
    <QuickStart
      steps={['Move only a top disk.', 'Never place a larger disk on a smaller one.', 'Move the full stack to the target peg.']}
      onLoadExample={loadExample}
      exampleLabel="Load 4-disk example"
      disabled={solving}
    />
    <div className="dsa-workspace dsa-hanoi">
    <div className="dsa-panel dsa-form">
      <h2 className="dsa-label dsa-title-bar">GAME SETTING</h2>
      <label className="dsa-form-row"><span className="dsa-label">Disk count</span><select className="dsa-input" value={diskText} disabled={solving} onChange={(event) => resetGame(Number(event.target.value),pegCount)}>{[3,4,5,6,7,8].map((count) => <option key={count} value={count}>{count} disks</option>)}</select></label>
      <label className="dsa-form-row"><span className="dsa-label">Peg count</span><select className="dsa-input" value={pegText} disabled={solving} onChange={(event) => resetGame(diskCount,Number(event.target.value))}>{[3,4,5].map((count) => <option key={count} value={count}>{count} pegs</option>)}</select></label>
      <label className="dsa-form-row"><span className="dsa-label">Solver speed</span><select className="dsa-input" value={speedMs} onChange={(event) => setSpeedMs(Number(event.target.value))}><option value={700}>Slow</option><option value={420}>Normal</option><option value={160}>Fast</option></select></label>
      <p className="dsa-help">Algorithm: {pegCount === 3 ? 'Classic recursion' : 'Frame–Stewart'} · Supports 3–8 disks and 3–5 pegs.</p>
      <hr className="dsa-rule" />
      <div className="dsa-actions"><Button onClick={handleAutoSolve}>{solving ? (paused ? 'Resume solve' : 'Pause solve') : 'Auto solve'}</Button><Button accent onClick={() => resetGame()}>Reset game</Button></div>
      <hr className="dsa-rule" />
      <div className="dsa-stats" aria-live="polite"><span className="dsa-label">STATS</span><p>MOVES TAKEN <strong>{moves}</strong></p><p>OPTIMAL MINIMUM <strong>{optimalMoves}</strong></p><p>ELAPSED TIME <strong>{formatElapsed(elapsedSeconds)}</strong></p><p>{phase}</p></div>
    </div>
    <div className="dsa-panel dsa-hanoi-board">
      <div className="dsa-pegs-wrap">
        <span className="dsa-label">MOVE ALL DISKS TO PEG {pegLabel(goal)}</span>
        <div className="dsa-pegs" style={{'--peg-count':board.length} as React.CSSProperties & {'--peg-count':number}}>
          {board.map((stack,peg) => <button type="button" key={peg} className={'dsa-peg' + (shakePeg === peg ? ' shake' : '')} aria-label={'Peg ' + pegLabel(peg) + ', ' + stack.length + ' disks' + (stack.length ? ', top disk ' + stack[stack.length - 1] : '') + (peg === goal ? ', target' : '')} aria-pressed={source === peg} disabled={solving || won} onClick={() => pick(peg)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (dragFromPeg !== null) { attemptMove(dragFromPeg,peg); setDragFromPeg(null); } }}>
            <span aria-hidden="true" className="dsa-stem" /><span aria-hidden="true" className="dsa-base" />
            <span className="dsa-disks" aria-hidden="true">
              {stack.map((disk,index) => {
                const isTop = index === stack.length - 1;
                return <span key={disk} draggable={isTop && !solving && !won} onDragStart={(event) => { event.stopPropagation(); setDragFromPeg(peg); setSource(peg); }} onDragEnd={() => setDragFromPeg(null)} className={'dsa-disk' + (source === peg && isTop ? ' active' : '')} style={{height:diskHeight,width:(24 + 70 * disk / diskCount) + '%',backgroundColor:diskColors[(disk - 1) % diskColors.length]}}>{'D' + disk}</span>;
              })}
            </span>
            <span className="dsa-peg-label">PEG {pegLabel(peg)}{peg === 0 ? ' (START)' : peg === goal ? ' (TARGET)' : ''}</span>
          </button>)}
        </div>
        {won && <p role="status" className="dsa-feedback">Puzzle solved in {moves} moves{moves === optimalMoves ? ' (optimal minimum)' : ' · optimal: ' + optimalMoves}.</p>}
        {!won && <Feedback notice={notice} fallback="Select a source peg, then a destination. Drag a top disk to move it." />}
      </div>
    </div>
    </div>
  </div>;
}

export default function Layer({simulation = 'stack'}) {
  const [mode, setMode] = useState(String(simulation).trim().toLowerCase());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    window.scrollTo(0,0);
    setMobileNavOpen(false);
  },[mode]);
  let view;
  if (mode === 'home' || mode === 'menu' || mode === 'members') view = null;
  else if (mode === 'tree') view = <BinaryTree />;
  else if (mode === 'search') view = <SearchTree />;
  else if (mode === 'hanoi') view = <Hanoi />;
  else view = <Parking key={mode} isStack={mode !== 'queue'} Button={Button} Feedback={Feedback} positiveInteger={positiveInteger} parkingExitSteps={parkingExitSteps} />;
  const currentStudy = STUDIES.find((study) => study.mode === mode);
  const navItems = [
    { mode: 'home', label: 'HOME' },
    { mode: 'menu', label: 'MENU' },
    { mode: 'members', label: 'MEMBERS' },
    ...STUDIES.map((study) => ({ mode: study.mode, label: study.navLabel })),
  ];
  return (
    <div className="dsa">
      <style>{styles}</style>
      <style>{shellStyles}</style>
      <nav
        className="dsa-app-nav"
        aria-label="Case study navigation"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && mobileNavOpen) {
            setMobileNavOpen(false);
            mobileNavToggleRef.current?.focus();
          }
        }}
      >
        <button
          ref={mobileNavToggleRef}
          type="button"
          className="dsa-mobile-nav-toggle"
          aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileNavOpen}
          aria-controls="dsa-primary-navigation"
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          <span className="dsa-mobile-nav-icon" aria-hidden="true"><span /><span /><span /></span>
          {mobileNavOpen ? 'CLOSE' : 'MENU'}
        </button>
        <div id="dsa-primary-navigation" className={'dsa-app-nav-links' + (mobileNavOpen ? ' is-open' : '')}>
          {navItems.map((item) => (
            <button
              type="button"
              key={item.mode}
              aria-current={mode === item.mode ? 'page' : undefined}
              onClick={() => { setMode(item.mode); setMobileNavOpen(false); if (mobileNavOpen) mobileNavToggleRef.current?.focus(); }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>
      {currentStudy && (
        <div className="dsa-below-header-actions">
          <button type="button" className="dsa-header-menu-return" onClick={() => setMode('menu')}>
            BACK TO MENU
          </button>
        </div>
      )}
      {mode === 'home' ? (
        <HomePage onSelect={setMode} />
      ) : mode === 'menu' ? (
        <MenuPage onSelect={setMode} />
      ) : mode === 'members' ? (
        <MembersPage />
      ) : (
        <main className="dsa-page">
          <header className="dsa-page-heading">
            <span className="dsa-page-kicker">
              CASE STUDY #{currentStudy?.number ?? ''} • {currentStudy?.label ?? mode.toUpperCase()}
            </span>
            <h1>{currentStudy?.title ?? 'Interactive Case Study'}</h1>
            <p>{currentStudy?.description}</p>
            {currentStudy && <p className="dsa-page-study-meta">{currentStudy.concept} · {currentStudy.complexity}</p>}
          </header>
          {view}
        </main>
      )}
    </div>
  );
}