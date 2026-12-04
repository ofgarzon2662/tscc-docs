import React from "react";
import useBaseUrl from "@docusaurus/useBaseUrl";

export default function HardwareDiagram() {
  const source = useBaseUrl("/img/tscc/tscc-hardware-topology.svg");
  return (
    <a className="hardware-diagram" href={source} aria-label="View full-size diagram of the TSCC hardware">
      <img
        src={source}
        width="900"
        height="730"
        loading="lazy"
        decoding="async"
        alt="TSCC topology. Users connect to login nodes, and Slurm schedules the Condo and Hotel clusters. Their 25G switches and shared storage connect through a 100G switch and the SDSC data center core to the campus network and Internet2/CENIC."
      />
      <span>View full-size diagram</span>
    </a>
  );
}
