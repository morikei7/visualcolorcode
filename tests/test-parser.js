const { lineColors } = require('../viewer/parser.js');

const sample = `void ProcessOrders(List<Order> orders) {
    foreach (var order in orders) {
        if (order.IsValid) {
            switch (order.Type) {
                case OrderType.Express:
                    ShipNow(order);
                    break;
                default:
                    Queue(order);
            }
        } else {
            try { Retry(order); }
            catch (Exception e) { Log(order); }
        }
    }
    // if (commented) { should not color }
    const char* s = "if (string) { nope }";
    if (x)
        DoSingleStatement();
    return;
}`;

const { lines } = lineColors(sample);
sample.split('\n').forEach((text, idx) => {
  const c = lines[idx];
  const tag = c ? `${c.type}:${c.depth}` : '-';
  console.log(String(idx).padStart(2), tag.padEnd(10), text);
});
