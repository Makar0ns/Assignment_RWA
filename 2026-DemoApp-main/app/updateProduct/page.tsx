"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [products, setProducts] = useState<any[]>([]);
  const [new_name, set_name] =  useState<any>();
  const [new_desc, set_desc] =  useState<any>();
  const [new_price, set_price] =  useState<any>();
  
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

  async function updateValues(id: string, name: string, desc: string, price: string){
      await fetch(`/api/updateProduct?id=${id}&name=${name}&description=${desc}&price=${price}`, {
      method: "PUT",
    });

    getProducts();
    set_name(null);
    set_desc(null);
    set_price(null);
  };




  return (
    <section className="page">
      <h1>Update Products Page</h1>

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
                <td> <input type="text" id="update_name" placeholder="Update ID" defaultValue={product.name} size={10} onChange={e => set_name(e.target.value)}></input></td>
                <td> <input type="text" id="update_desc" placeholder="Update description" defaultValue={product.description} size={30} onChange={e => set_desc(e.target.value)}></input></td>
                <td> <input type="text" id="update_price" placeholder="Update price" defaultValue={product.price} size={10} onChange={e => set_price(e.target.value)}></input></td>
                <td>
                  <button onClick={() => deleteProduct(product.id)}>
                    Delete
                  </button>
                </td>
                <td>
                  <button onClick={() => updateValues(product.id, new_name ? new_name : product.name, new_desc ? new_desc : product.description, new_price ? new_price : product.price)}>
                    Update
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}