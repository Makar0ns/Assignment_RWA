
import { NextRequest, NextResponse } from "next/server";
import { db, authenticate } from "@/lib/database";

export async function POST(request: NextRequest) {
  try {
    await authenticate();

    const { searchParams } = new URL(request.url);

    const name = searchParams.get("name");
    const description = searchParams.get("description");
    const price = searchParams.get("price");

    if (!name || !description || price === null || price.trim() === "") {
      return NextResponse.json(
        { error: "Name, description and price are required" },
        { status: 400 }
      );
    }


    const product = await db.collection("products").create({
      name: name,
      description: description,
      price: price,
    });

    // send the OK back to the client with the created product
    return NextResponse.json(product, { status: 201 });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
