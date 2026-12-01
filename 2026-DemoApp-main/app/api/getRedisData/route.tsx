import { NextResponse } from "next/server";
import { createClient } from 'redis';

export async function GET() {

    const client = createClient({
    username: 'default',
    password: 'fQJKdUFvUMCYozCM6VTMJuYiOH8aKuE2',
    socket: {
        host: 'retroclear-bath-recognizable-38334.db.redis.io',
        port: 14804
    }
    });

  client.on('error', err => console.log('Redis Client Error', err));

  try {
    await client.connect();
    let result = await client.json.get("homeContent");

    if (result === null) {
      console.log("Home content: cache miss");
    } else {
      console.log("Home content: cache hit");
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to load home content:", error);
    return NextResponse.json(
      { error: "Could not load home content" },
      { status: 500 },
    );
  } finally {
    if (client.isOpen) client.destroy();
  }
}




