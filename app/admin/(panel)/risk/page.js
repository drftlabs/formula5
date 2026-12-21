import { serviceClient } from "@/lib/supabase/server";
import { getRules } from "@/lib/riskData";
import RiskRules from "@/components/admin/RiskRules";

export default async function Risk() {
  const sb = serviceClient();
  const rules = await getRules(sb);
  const { error } = await sb.from("risk_rules").select("id").limit(1);
  return (
    <>
      <h1>COD risk rules</h1>
      <p className="sub">Decide which cash-on-delivery orders are marked "Call to check" for your team, and when a small online token is asked. Customers never see why. Online and part-pay orders never get a token.</p>
      {error && <p className="flash err">Run <code>supabase/migration_12.sql</code> in Supabase → SQL Editor to turn this on.</p>}
      <RiskRules initial={rules} />
    </>
  );
}
