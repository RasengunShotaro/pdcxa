import { createHash, generateKeyPairSync, sign } from "node:crypto";

const ハッシュ = (value: string | Buffer): Buffer =>
  createHash("sha256").update(value).digest();

const 公開鍵の座標 = (value: string | undefined): Buffer => {
  if (!value) {
    throw new Error("公開鍵を取り出せない");
  }
  return Buffer.from(value, "base64url");
};

export const テスト用の端末を作る = (): {
  公開鍵: string;
  署名する: (params: {
    credentialId: string;
    challenge: string;
    origin: string;
  }) => Record<string, unknown>;
} => {
  const { publicKey, privateKey } = generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const { x, y } = publicKey.export({ format: "jwk" });

  return {
    // COSE_Key（RFC 9053 の EC2・ES256・P-256）を CBOR で並べた形
    公開鍵: Buffer.concat([
      Buffer.from("a5010203262001215820", "hex"),
      公開鍵の座標(x),
      Buffer.from("225820", "hex"),
      公開鍵の座標(y),
    ]).toString("base64"),

    署名する: ({ credentialId, challenge, origin }) => {
      const clientData = Buffer.from(
        JSON.stringify({ type: "webauthn.get", challenge, origin }),
      );
      const 本人確認済みの印と回数 = Buffer.from("0500000000", "hex");
      const authenticatorData = Buffer.concat([
        ハッシュ(new URL(origin).hostname),
        本人確認済みの印と回数,
      ]);
      return {
        id: credentialId,
        rawId: credentialId,
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: clientData.toString("base64url"),
          authenticatorData: authenticatorData.toString("base64url"),
          signature: sign(
            "sha256",
            Buffer.concat([authenticatorData, ハッシュ(clientData)]),
            privateKey,
          ).toString("base64url"),
        },
      };
    },
  };
};
