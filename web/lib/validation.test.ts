import { describe, expect, it } from "vitest";
import { schemaTelephone } from "./validation";

describe("schemaTelephone", () => {
  it.each(["20123456", "20 123 456", "+216 20.123.456", "0021620123456"])("accepte %s", (saisie) => {
    expect(schemaTelephone.parse(saisie)).toBe("20123456");
  });
  it.each(["", "2012345", "201234567", "+33612345678", "10123456", "20abc456"])("refuse « %s »", (saisie) => {
    expect(schemaTelephone.safeParse(saisie).success).toBe(false);
  });
});
