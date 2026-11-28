"use client"
import Image from 'next/image'
import { useState } from 'react';


// app/page.tsx
export default function Home() {


  const [name, setName] = useState<any>();
  const [description, setDesc] = useState<any>();
  const [price, setPrice] = useState<any>();
  
  async function handleSubmit(){
    await fetch(`/api/addProduct?name=${name}&description=${description}&price=${price}`, {
      method: "POST",
    });

    setName("");
    setDesc("");
    setPrice("");
  }



  return (
    <section className="page">
      <p className="eyebrow"></p>
      <h1>Add Product Page</h1>              

      <div className="card">
       <h2>Here you can add laptops to the list</h2>
        <form onSubmit={handleSubmit}>
          <label>Enter laptop name:<br></br>
            <input
              type="text" 
              value={name}
              size={15}
              onChange={e => setName(e.target.value)}
            />
          </label><br></br><br></br>
          <label>Enter laptop description:<br></br>
            <input
              type="text" 
              value={description}
              size={30}
              onChange={e => setDesc(e.target.value)}
            />
          </label><br></br><br></br>
          <label>Enter laptop price:<br></br>
            <input
              type="text" 
              value={price}
              size={15}
              onChange={e => setPrice(e.target.value)}
            />
          </label><br></br><br></br>
          <input type="submit" defaultValue="Submit"/>
        </form>

      </div>
    </section>
  );
}
