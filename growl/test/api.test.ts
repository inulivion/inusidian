import { beforeEach, describe, expect, it } from "vitest";
import { addDays, today } from "../src/lib/date";
import { asUser, createCard, createDeck, mockJwks, tokenFor } from "./helpers";
import app from "../src";
import { env } from "cloudflare:workers";

beforeEach(() => {
  mockJwks();
});

describe("認証", () => {
  it("トークンなしは 401", async () => {
    const res = await app.request("/api/me", {}, env);
    expect(res.status).toBe(401);
  });

  it("audience が違うトークンは 401", async () => {
    const token = await tokenFor("a@example.com", { aud: "https://other" });
    const res = await app.request(
      "/api/me",
      { headers: { Authorization: `Bearer ${token}` } },
      env,
    );
    expect(res.status).toBe(401);
  });

  it("メールクレームがないトークンは 401", async () => {
    const token = await tokenFor("a@example.com", {
      "http://claim/email": undefined,
    });
    const res = await app.request(
      "/api/me",
      { headers: { Authorization: `Bearer ${token}` } },
      env,
    );
    expect(res.status).toBe(401);
  });

  it("初回アクセスでユーザーを作成し、2 回目は同じユーザー", async () => {
    const user = await asUser();
    const first = await user.get("/me");
    const second = await user.get("/me");
    expect(first.status).toBe(200);
    expect(first.json.email).toBe(user.email);
    expect(second.json.id).toBe(first.json.id);
  });
});

describe("デッキ", () => {
  it("作成・一覧・詳細・更新・削除", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    expect(deck.cardFields.map((f) => f.fieldName)).toEqual(["表", "裏"]);

    await createCard(user, deck, "apple", "りんご");
    const list = await user.get("/decks");
    expect(list.json).toHaveLength(1);
    expect(list.json[0]).toMatchObject({
      id: deck.id,
      cardCount: 1,
      dueCardCount: 1,
    });

    const detail = await user.get(`/decks/${deck.id}`);
    expect(detail.json.cards).toHaveLength(1);
    expect(
      detail.json.cards[0].cardValues.map(
        (v: { content: string }) => v.content,
      ),
    ).toEqual(["apple", "りんご"]);

    const updated = await user.patch(`/decks/${deck.id}`, {
      deckName: "英単語2",
      deckDescription: "説明",
      cardFields: [{ fieldId: deck.cardFields[0]!.id, fieldName: "英語" }],
    });
    expect(updated.status).toBe(200);
    expect(updated.json.deckName).toBe("英単語2");
    expect(
      updated.json.cardFields.map((f: { fieldName: string }) => f.fieldName),
    ).toEqual(["英語", "裏"]);

    expect((await user.delete(`/decks/${deck.id}`)).status).toBe(204);
    expect((await user.get(`/decks/${deck.id}`)).status).toBe(404);
    expect((await user.get("/decks")).json).toHaveLength(0);
  });

  it("他人のデッキ・カードにはアクセスできない", async () => {
    const owner = await asUser();
    const other = await asUser();
    const deck = await createDeck(owner);
    const card = await createCard(owner, deck, "a", "b");

    expect((await other.get(`/decks/${deck.id}`)).status).toBe(404);
    expect((await other.delete(`/decks/${deck.id}`)).status).toBe(404);
    expect((await other.get(`/decks/${deck.id}/cards/${card.id}`)).status).toBe(
      404,
    );
    expect(
      (
        await other.post(`/decks/${deck.id}/cards/${card.id}/reviews`, {
          result: "success",
          answerTime: 1,
        })
      ).status,
    ).toBe(404);
    // 自分のデッキ経由でも他人のカードは触れない
    const otherDeck = await createDeck(other);
    expect(
      (await other.delete(`/decks/${otherDeck.id}/cards/${card.id}`)).status,
    ).toBe(404);
  });

  it("不正な入力は 400", async () => {
    const user = await asUser();
    const res = await user.post("/decks", {
      deckName: " ",
      deckDescription: "x",
      cardFields: [],
    });
    expect(res.status).toBe(400);
    expect(res.json.message).toBe("Invalid request");
  });
});

describe("カード", () => {
  it("前後のカード ID（一覧は新しい順、next は一つ新しいカード）", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    const c1 = await createCard(user, deck, "1", "1");
    const c2 = await createCard(user, deck, "2", "2");
    const c3 = await createCard(user, deck, "3", "3");
    // 同一秒に作成されても ID で順序が決まることを確認するため、一覧の順序を正とする
    const ids: string[] = (await user.get(`/decks/${deck.id}`)).json.cards.map(
      (c: { id: string }) => c.id,
    );
    expect(new Set(ids)).toEqual(new Set([c1.id, c2.id, c3.id]));

    const middle = await user.get(`/decks/${deck.id}/cards/${ids[1]}`);
    expect(middle.json.nextId).toBe(ids[0]);
    expect(middle.json.prevId).toBe(ids[2]);
    const newest = await user.get(`/decks/${deck.id}/cards/${ids[0]}`);
    expect(newest.json.nextId).toBeNull();
  });

  it("更新は既存値を上書きし、未登録フィールドは追加する。他デッキのフィールドは 400", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    const [f1, f2] = deck.cardFields;
    const created = await user.post(`/decks/${deck.id}/cards`, {
      values: [{ cardFieldId: f1!.id, content: "front" }],
    });
    const cardId = created.json.id;

    const updated = await user.patch(`/decks/${deck.id}/cards/${cardId}`, {
      values: [
        { cardFieldId: f1!.id, content: "front2" },
        { cardFieldId: f2!.id, content: "back" },
      ],
    });
    expect(updated.status).toBe(200);
    expect(
      updated.json.cardValues.map((v: { content: string }) => v.content),
    ).toEqual(["front2", "back"]);

    const otherDeck = await createDeck(user);
    const bad = await user.patch(`/decks/${deck.id}/cards/${cardId}`, {
      values: [{ cardFieldId: otherDeck.cardFields[0]!.id, content: "x" }],
    });
    expect(bad.status).toBe(400);

    expect(
      (await user.delete(`/decks/${deck.id}/cards/${cardId}`)).status,
    ).toBe(204);
    expect((await user.get(`/decks/${deck.id}/cards/${cardId}`)).status).toBe(
      404,
    );
  });
});

describe("復習", () => {
  it("正解で間隔が伸び、不正解でリセットされる。due から外れる", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    const card = await createCard(user, deck, "a", "b");
    expect(card.nextReviewDate).toBe(today());

    let due = await user.get(`/decks/${deck.id}/cards?due=true`);
    expect(due.json.map((c: { id: string }) => c.id)).toEqual([card.id]);

    const success1 = await user.post(
      `/decks/${deck.id}/cards/${card.id}/reviews`,
      {
        result: "success",
        answerTime: 3,
      },
    );
    expect(success1.status).toBe(201);
    expect(success1.json).toEqual({
      successCount: 1,
      reviewInterval: 1,
      nextReviewDate: addDays(today(), 1),
    });

    const success2 = await user.post(
      `/decks/${deck.id}/cards/${card.id}/reviews`,
      {
        result: "success",
        answerTime: 12,
      },
    );
    // (2*2 - 1 + 1) * 0.8 = 3.2 -> 3
    expect(success2.json).toEqual({
      successCount: 2,
      reviewInterval: 3,
      nextReviewDate: addDays(today(), 3),
    });

    due = await user.get(`/decks/${deck.id}/cards?due=true`);
    expect(due.json).toHaveLength(0);
    expect((await user.get("/decks")).json[0].dueCardCount).toBe(0);

    const failure = await user.post(
      `/decks/${deck.id}/cards/${card.id}/reviews`,
      {
        result: "failure",
        answerTime: 20,
      },
    );
    expect(failure.json).toEqual({
      successCount: 0,
      reviewInterval: 0,
      nextReviewDate: today(),
    });
  });
});

describe("統計", () => {
  it("学習履歴・成功回数分布・学習日", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    const c1 = await createCard(user, deck, "a", "b");
    await createCard(user, deck, "c", "d");
    await user.post(`/decks/${deck.id}/cards/${c1.id}/reviews`, {
      result: "success",
      answerTime: 1,
    });

    const history = await user.get("/stats/learning-history");
    expect(history.json).toHaveLength(7);
    expect(history.json[6]).toEqual({
      date: today(),
      newCards: 2,
      reviewedCards: 1,
    });
    expect(history.json[0].date).toBe(addDays(today(), -6));

    const dist = await user.get("/stats/card-distribution");
    expect(dist.json).toEqual([
      { successCount: 1, cardsCount: 1 },
      { successCount: 2, cardsCount: 0 },
      { successCount: 3, cardsCount: 0 },
      { successCount: 4, cardsCount: 0 },
      { successCount: 5, cardsCount: 0 },
    ]);

    const [y, m, d] = today().split("-").map(Number);
    const days = await user.get(`/stats/studied-days?year=${y}&month=${m}`);
    expect(days.json).toEqual({ studiedDays: [d] });

    expect(
      (await user.get("/stats/studied-days?year=2026&month=13")).status,
    ).toBe(400);
  });
});

describe("エクスポート / インポート", () => {
  it("エクスポートしたデッキを同じ内容でインポートできる", async () => {
    const user = await asUser();
    const deck = await createDeck(user);
    const card = await createCard(user, deck, "apple", "りんご");
    await createCard(user, deck, "orange", "みかん");
    await user.post(`/decks/${deck.id}/cards/${card.id}/reviews`, {
      result: "success",
      answerTime: 2.5,
    });

    const exported = (await user.get(`/decks/${deck.id}/export`)).json;
    expect(exported.cards).toHaveLength(2);

    const imported = await user.post("/decks/import", exported);
    expect(imported.status).toBe(201);
    const reExported = (await user.get(`/decks/${imported.json.id}/export`))
      .json;
    // 同一秒に作成されたカードの並びは新しく振られる ID に依存するため、内容で並べて比較する
    type Exported = {
      deckInfo: unknown;
      cards: { fieldValues: { content: string }[] }[];
    };
    const normalize = (d: Exported) => ({
      ...d,
      cards: [...d.cards].sort((a, b) =>
        a.fieldValues[0]!.content.localeCompare(b.fieldValues[0]!.content),
      ),
    });
    expect(normalize(reExported)).toEqual(normalize(exported));
  });

  it("旧 Spring 版の形式（秒なし・小数秒・null）を受け付ける", async () => {
    const user = await asUser();
    const res = await user.post("/decks/import", {
      deckInfo: {
        deckName: "legacy",
        deckDescription: "from spring",
        createdAt: "2025-04-01T10:20",
        updatedAt: "2025-04-02T10:20:30.123456",
        cardFields: [
          { fieldName: "front", fieldType: "text" },
          { fieldName: "back", fieldType: "text" },
        ],
      },
      cards: [
        {
          successCount: null,
          reviewInterval: null,
          nextReviewDate: null,
          cardCreatedAt: "2025-04-01T10:21:00",
          cardUpdatedAt: null,
          fieldValues: [
            { fieldName: "front", content: "dog" },
            { fieldName: "back", content: "犬" },
          ],
          cardLogs: [
            {
              answerTime: 4.2,
              nextReviewInterval: 1,
              createdAt: "2025-04-02T08:00:00",
            },
          ],
        },
      ],
    });
    expect(res.status).toBe(201);

    const exported = (await user.get(`/decks/${res.json.id}/export`)).json;
    expect(exported.deckInfo).toMatchObject({
      createdAt: "2025-04-01T10:20:00",
      updatedAt: "2025-04-02T10:20:30",
    });
    expect(exported.cards[0]).toMatchObject({
      successCount: 0,
      reviewInterval: 0,
      nextReviewDate: today(),
      cardCreatedAt: "2025-04-01T10:21:00",
      cardUpdatedAt: "2025-04-01T10:21:00",
      fieldValues: [
        { fieldName: "front", content: "dog" },
        { fieldName: "back", content: "犬" },
      ],
      cardLogs: [
        {
          answerTime: 4.2,
          nextReviewInterval: 1,
          createdAt: "2025-04-02T08:00:00",
        },
      ],
    });
  });

  it("存在しないフィールド名を含むと 400 で、何も作られない", async () => {
    const user = await asUser();
    const res = await user.post("/decks/import", {
      deckInfo: {
        deckName: "x",
        deckDescription: "y",
        cardFields: [{ fieldName: "a", fieldType: "text" }],
      },
      cards: [
        { fieldValues: [{ fieldName: "zzz", content: "1" }], cardLogs: [] },
      ],
    });
    expect(res.status).toBe(400);
    expect((await user.get("/decks")).json).toHaveLength(0);
  });

  it("大量のカードも 1 リクエストでインポートできる", async () => {
    const user = await asUser();
    const cards = Array.from({ length: 3000 }, (_, i) => ({
      cardCreatedAt: "2025-01-01T00:00:00",
      fieldValues: [
        { fieldName: "front", content: `word-${i}-${"x".repeat(100)}` },
        { fieldName: "back", content: `意味-${i}-${"y".repeat(100)}` },
      ],
      cardLogs: [
        {
          answerTime: 1,
          nextReviewInterval: 1,
          createdAt: "2025-01-02T00:00:00",
        },
      ],
    }));
    const res = await user.post("/decks/import", {
      deckInfo: {
        deckName: "big",
        deckDescription: "big",
        cardFields: [
          { fieldName: "front", fieldType: "text" },
          { fieldName: "back", fieldType: "text" },
        ],
      },
      cards,
    });
    expect(res.status).toBe(201);
    const list = await user.get("/decks");
    expect(list.json[0].cardCount).toBe(3000);
  });
});
