"use client";
import React from "react";
import { Nav }            from "@/components/Nav";
import { CreatePage }     from "@/components/create/CreatePage";
import { ProcessingPage } from "@/components/processing/ProcessingPage";
import { OutputPage }     from "@/components/output/OutputPage";
import { useView }        from "@/store/assessmentStore";
import "@/styles/globals.css";

export default function Home() {
  const view = useView();

  return (
    <div className="app">
      <Nav />
      {view === "create"     && <CreatePage />}
      {view === "processing" && <ProcessingPage />}
      {view === "output"     && <OutputPage />}
    </div>
  );
}
