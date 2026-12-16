"use client";

import * as React from "react";

type Module = { n: string; title: string; desc: string };

/** HRM landing signature: an index of modules where hovering a row reveals its preview. */
export function HrmSommaire({ modules }: { modules: Module[] }) {
  const [active, setActive] = React.useState(0);
  const current = modules[active] ?? modules[0];

  return (
    <div className="summ">
      <div className="slist">
        {modules.map((m, i) => (
          <div
            key={m.n}
            className={`srow${i === active ? " on" : ""}`}
            tabIndex={0}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
          >
            <span className="sn">{m.n}</span>
            <span className="st">{m.title}</span>
            <span className="sar">→</span>
          </div>
        ))}
      </div>

      <aside className="sprev">
        <div className="ph">
          <div className="pn">{current.n}</div>
          <div className="pt">{current.title}</div>
          <div className="pd">{current.desc}</div>
        </div>
        <div className="pfig">
          {[16, 58, 100, 142].map((top) => (
            <div className="row" style={{ top }} key={top}>
              <span className="av" />
              <span className="ln w1" />
              <span className="ln w2" />
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
