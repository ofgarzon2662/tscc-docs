import React from "react";
import useBaseUrl from "@docusaurus/useBaseUrl";

export default function GuideSearchBar() {
  const searchPage = useBaseUrl("/search/");
  return (
    <form className="tscc-search" role="search" action={searchPage} method="get">
      <input
        aria-label="Search documentation"
        name="q"
        type="search"
        autoComplete="off"
        placeholder="Search docs"
        required
      />
      <button type="submit">Search</button>
    </form>
  );
}
