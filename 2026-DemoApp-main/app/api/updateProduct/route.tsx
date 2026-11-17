import { NextRequest, NextResponse } from "next/server";
import { db, authenticate } from "@/lib/database";

export async function PATCH(request: NextRequest) {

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

        //getting the record with current id
        const product = await db.collection("products").getOne(id);

        //if no attributes were provided, no update 
        if(!name && !description && !price){
            return NextResponse.json(
                { error: "No variables to change were provided!" },
                { status: 400 },
            );
        }

        //if new attribute is different and not empty then choose it, if not, choose the old attribute
        const new_name = name?.localeCompare(product.name)==0 && name.length!=0 ? name : product.name;
        const new_description = description?.localeCompare(product.description)==0  && description.length!=0 ? description : product.description;
        const new_price = price?.localeCompare(product.price)==0 && price.length!=0 ? price : product.price;

        const body = {
            "name" : new_name,
            "description" : new_description,
            "price" : new_price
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