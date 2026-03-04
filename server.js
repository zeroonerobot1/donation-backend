const express = require("express");
const fetch = require("node-fetch");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE
);

app.post("/verify-btc", async (req, res) => {

  const { txid } = req.body;

  if (!txid) {
    return res.status(400).json({ error: "TXID obrigatório" });
  }

  try {
    const response = await fetch(
      `https://api.blockcypher.com/v1/btc/main/txs/${txid}`
    );

    const data = await response.json();

    if (data.confirmations >= 1) {

      await supabase
        .from("donations")
        .update({ status: "CONFIRMED" })
        .eq("txid", txid);

      return res.json({ status: "CONFIRMED" });
    }

    return res.json({ status: "PENDING" });

  } catch (error) {
    return res.status(500).json({ error: "Erro ao verificar transação" });
  }

});

app.get("/", (req, res) => {
  res.send("Donation Backend Running");
});

app.listen(process.env.PORT || 3000);
app.post("/donate", async (req, res) => {
  const { name, amount, message } = req.body;

  if (!name || !amount) {
    return res.status(400).json({ error: "Name and amount required" });
  }

  const { data, error } = await supabase
    .from("donations")
    .insert([
      {
        name,
        amount,
        message
      }
    ]);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json({ success: true });
});
