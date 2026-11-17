import { NextRequest, NextResponse } from "next/server";
import { db, authenticate } from "@/lib/database";

export async function DELETE(request: NextRequest) {

    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
        return NextResponse.json(
            { error: "Product ID is required" },
            { status: 400 },
        );
    }

    try {
        await authenticate();
        await db.collection("products").delete(id);

        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("Failed to delete product", id, error);

        return NextResponse.json(
        { error: "Could not delete the product" },
        { status: 500 },
        );
    }
}