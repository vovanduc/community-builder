import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "A status question reads the journey before answering.",
  async test(t) {
    await t.send("Feature nào đang in-progress? Dùng read_journey, không đoán.");
    t.succeeded();
    t.calledTool("read_journey");
    t.notCalledTool("save_note");
    t.check(t.reply, includes(/F004/));
  },
});
