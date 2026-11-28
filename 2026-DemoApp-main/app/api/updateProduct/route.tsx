import { NextRequest, NextResponse } from "next/server";
import { db, authenticate } from "@/lib/database";

export async function PUT(request: NextRequest) {

    const params = request.nextUrl.searchParams;
    const id = params.get("id");
    const name = params.get("name")?.trim();
    const description = params.get("description")?.trim();
    const price = params.get("price");

    if (!id) {
        return NextResponse.json(
            { error: "Product ID is required" },
            { status: 400 },
        );
    }

    try {
        await authenticate();

        const body = {
            "name" : name,
            "description" : description,
            "price" : price
        }

        //waiting to update products in the database
        const updatedProduct = await db.collection("products").update(id, body);

        return NextResponse.json(updatedProduct, { status: 200 });
    } catch (error) {
        console.error("Failed to update product: ", id, error);

        return NextResponse.json(
        { error: "Could not update the product" },
        { status: 500 },
        );
    }
}