import React from "react";
import {useLocation} from "@docusaurus/router";
import useBaseUrl from "@docusaurus/useBaseUrl";
import Layout from "@theme-original/Layout";

export default function SearchLandmarkLayout({children, ...props}) {
  const {pathname} = useLocation();
  const searchPath = useBaseUrl("/search/");
  return (
    <Layout {...props}>
      {pathname === searchPath || pathname === searchPath.slice(0, -1)
        ? <main>{children}</main>
        : children}
    </Layout>
  );
}
