import Image from 'next/image'

// app/page.tsx
export default async function Home() {
    const res = await fetch('http://localhost:3000/api/getAllProducts');

    const data: {
      id: string;
      description: string;
      price: string;
    }[] = await res.json();

    return (
      <section className="page">
        <h1>Product List Page</h1>
        <div className="card">
          <h2>Here you can find all available laptops at the moment!</h2>

          {data.map((item) => (
            <div key={item.id}>
              <p>ID: {item.id}</p>
              <p>Description: {item.description}</p>
              <p>Price: €{item.price}</p>
              <hr />
            </div>
          ))}
          
        </div>
      </section>
    );
}
