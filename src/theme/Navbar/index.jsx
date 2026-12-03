import React from "react";
import useBaseUrl from "@docusaurus/useBaseUrl";
import Navbar from "@theme-original/Navbar";

export default function BrandedNavbar(props) {
  const sdsc = useBaseUrl("/img/brand/sdsc-wordmark.svg");
  const hsdsc = useBaseUrl("/img/brand/ucsd-hsdsc-logo.svg");
  return (
    <>
      <header className="tscc-masthead">
        <a href="https://www.sdsc.edu/">
          <img src={sdsc} width="220" height="40" alt="San Diego Supercomputer Center" />
        </a>
        <a href="https://hsdsc.ucsd.edu/">
          <img src={hsdsc} width="208" height="55" alt="UC San Diego Halıcıoğlu School of Data Science and Computing" />
        </a>
      </header>
      <Navbar {...props} />
    </>
  );
}
