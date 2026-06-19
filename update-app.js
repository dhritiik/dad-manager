const fs = require('fs');

let content = fs.readFileSync('src/App.jsx', 'utf8');

// Replace table with responsive version
content = content.replace(
  /<table className="w-full text-left text-sm">[\s\S]*?<\/table>/,
  `
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-slate-400">
                  <tr className="border-b border-white/10">
                    <th className="px-4 py-3 font-medium">Batch Details</th>
                    <th className="px-4 py-3 font-medium">Specifications</th>
                    <th className="px-4 py-3 font-medium">Fulfillment Status</th>
                    <th className="px-4 py-3 font-medium">Dispatch Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <OrderRow key={order.id} order={order} updateOrder={updateOrder} />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 lg:hidden">
              {filteredOrders.map((order) => (
                <OrderCard key={order.id} order={order} updateOrder={updateOrder} />
              ))}
            </div>
  `.trim()
);

fs.writeFileSync('src/App.jsx', content);
