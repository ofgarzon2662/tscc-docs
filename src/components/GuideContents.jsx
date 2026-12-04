import React from "react";
import {guideGroups} from "../guide-sections.mjs";

function ContentsLinks() {
  return (
    <nav aria-label="Guide contents">
      {guideGroups.map(({label, sections}) => (
        <div className="contents-group" key={label}>
          <p>{label}</p>
          <ul>
            {sections.map(({id, title}) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function GuideContents() {
  function selectMobileTopic(event) {
    const link = event.target.closest("a[href^='#']");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.currentTarget.open = false;
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
  }

  return (
    <>
      <div className="guide-contents-desktop" id="guide-contents">
        <p className="contents-heading">On this page</p>
        <ContentsLinks />
      </div>
      <details className="guide-contents-mobile" onClick={selectMobileTopic}>
        <summary>On this page</summary>
        <ContentsLinks />
      </details>
    </>
  );
}
