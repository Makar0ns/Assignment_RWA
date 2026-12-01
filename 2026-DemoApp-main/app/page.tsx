import { createClient } from "redis";
import Image from 'next/image';


type HomeContent = {
  title: "",
  introduction: "";
  heading: "";
  features: "";
  navigation: "";
};

async function getHomeContent(): Promise<HomeContent> {
  const redisUrl = process.env.REDIS_URL;

  const client = createClient({ url: redisUrl });
  client.on("error", (error) => {
    console.error("Redis connection error:", error);
  });

  try {
    await client.connect();
    const content = await client.json.get("homeContent");

    if (!content) 
      throw new Error("Home content was not found");
    else
      console.log("Cache accessed");

    return content as HomeContent;
  } 
  finally {
    if (client.isOpen) client.destroy();
  }
}

// app/page.tsx
export default async function Home() {
  let content: HomeContent;

  try {
    content = await getHomeContent();
  } catch (error) {
    console.error("Failed to load home content:", error);
    return <p>Could not load home content. Please try again.</p>;
  }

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
        /><br></br>

        <Image
            src="https://storage-b00175963.b-cdn.net/laptop_1.jpg"
            width={300}
            height={200}
            alt="Picture of laptops"
            style={{ display: "block", margin: " auto"}}
        /><br></br>

        <Image
            src="https://storage-b00175963.b-cdn.net/laptop_2.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        /><br></br>

        <Image
            src="https://storage-b00175963.b-cdn.net/laptop_3.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        /><br></br>

        <Image
            src="https://storage-b00175963.b-cdn.net/laptop_4.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        /><br></br>

         <Image
            src="https://storage-b00175963.b-cdn.net/laptop_5.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        /><br></br>


         <Image
            src="https://storage-b00175963.b-cdn.net/laptop_6.jpg"
            width={300}
            height={200}
            alt="Picture of a laptop"
            style={{ display: "block", margin: " auto"}}
        /><br></br>
      </div>
    </section>
  );
}
