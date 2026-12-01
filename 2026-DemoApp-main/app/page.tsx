"use client";

import { useEffect, useState } from "react";
import Image from 'next/image';


type HomeContent = {
  title: "",
  introduction: "";
  heading: "";
  features: "";
  navigation: "";
};

// app/page.tsx
export default function Home() {
  const [content, setContent] = useState<HomeContent | null>(null);
  const [error, setError] = useState("");

  async function getContent(){
      try {
        const response = await fetch("/api/getRedisData");
        if (!response.ok) throw new Error("Could not load home content");
        setContent(await response.json());
      } catch {
        setError("Could not load home content. Please try again.");
      }
  };

  useEffect(() => {
    getContent();
  }, []);

  if (error) return <p>{error}</p>;
  if (!content) return <p>Loading...</p>;

  return (
    <section className="page">
      <p className="eyebrow"></p>
      <h1>{content.title}</h1>
     <p className="description">
        {content.introduction}
      </p>

      <div className="card">
        <h2>{content.heading}</h2>
        <p>
          {content.features}
        </p>
        <p style={{marginBottom: "30px"}}>
          {content.navigation}
        </p>

        <Image
            src="https://storage-b00175963.b-cdn.net/laptop.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        />
      </div>
    </section>
  );
}
