"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [products, setProducts] = useState<any[]>([]);
  const [updateSelected, setUpdate] = useState(Boolean);

  const getProducts = async () => {
    const res = await fetch("/api/getAllProducts");
    setProducts(await res.json());
  };

  useEffect(() => {
    getProducts();
  }, []);

  const deleteProduct = async (id: string) => {
    await fetch(`/api/deleteProduct?id=${id}`, {
      method: "DELETE",
    });

    getProducts();
  };

   const updateProduct = async (id: string, name: string, description: string, price: number) => {
    await fetch(`/api/updateProduct?id=${id}&name=${name}&description=${description}&price=${price}`, {
      method: "PATCH",
    });

    getProducts();
  };

  return (
    <section className="page">
      <h1>Update Products</h1>

      <div className="card">
        <h2>Update Products</h2>

        <table>
          <tbody>
            <tr>
              <td>Name</td>
              <td>Description</td>
              <td>Price</td>
            </tr>
            {products.map((product) => (
              <tr key={product.id}>
                {updateSelected ? <td>Update cell</td> : <td>{product.name}</td>}
                <td>{product.description}</td>
                <td>{product.price}</td>
                <td>
                  <button onClick={() => deleteProduct(product.id)}>
                    Delete
                  </button>
                </td>
                <td>
                  <button onClick={() => setUpdate(true)}>
                    Update
                  </button>
                </td>
                {/*
                updateSelected 
                  ? 
                  <td>
                    <button onClick={() => updateProduct()}>
                      Submit 
                    </button>
                  </td> 
                  : 
                  <td></td>
                */}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}