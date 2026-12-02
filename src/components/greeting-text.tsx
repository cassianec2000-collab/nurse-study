"use client";

import { useEffect, useState } from "react";
import { greeting } from "@/lib/study";

/** "Bom dia / Boa tarde / Boa noite" de acordo com o relógio do celular */
export function GreetingText({ name }: { name: string }) {
  const [hello, setHello] = useState("Olá");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o horário só existe no navegador
    setHello(greeting(new Date().getHours()));
  }, []);
  return (
    <>
      {hello}, {name}!
    </>
  );
}
