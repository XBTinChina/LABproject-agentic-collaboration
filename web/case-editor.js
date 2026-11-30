/* Edit an existing case without rewriting its study protocol. */
(() => {
  "use strict";

  const reserved = new Set(["id", "title", "brief", "private", "demo", "truth", "protocol_order"]);
  const scalar = value => ["string", "number", "boolean"].includes(typeof value);
  const pretty = key => key.replace(/_/g, " ").replace(/^./, s => s.toUpperCase());

  function duplicate(pack, original) {
    const ids = new Set(pack.cases.map(c => c.id));
    let n = 1;
    while (ids.has(original.id + "_copy_" + n)) n++;
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = original.id + "_copy_" + n;
    copy.title = (original.title || original.id) + " (copy " + n + ")";
    pack.cases.push(copy);
    return copy;
  }

  function leaves(object, path = []) {
    const fields = [];
    if (!object || typeof object !== "object" || Array.isArray(object)) return fields;
    for (const [key, value] of Object.entries(object)) {
      const full = path.concat(key);
      if (scalar(value)) fields.push({object, key, path:full, value});
      else if (value && typeof value === "object" && !Array.isArray(value)) fields.push(...leaves(value, full));
    }
    return fields;
  }

  // A comparison of a keyed answer against an enumerated action supplies its legal choices.
  function optionsFor(pack, field) {
    const ref = "$truth." + field.path.join(".");
    const byId = new Map(pack.protocol.map(s => [s.id, s]));
    function optionsFrom(expression) {
      if (typeof expression === "string" && expression.startsWith("$answers.")) {
        const options = byId.get(expression.slice(9))?.options;
        return Array.isArray(options) && options.every(x => typeof x === "string") ? options : undefined;
      }
      if (expression?.op === "plurality" && Array.isArray(expression.options)) return expression.options;
    }
    function search(node) {
      if (!node || typeof node !== "object") return;
      if (node.op === "eq") {
        const counterpart = node.left === ref ? node.right : node.right === ref ? node.left : undefined;
        const candidates = optionsFrom(counterpart);
        if (candidates?.includes(field.value)) return candidates;
      }
      for (const value of Object.values(node)) {
        const found = search(value);
        if (found) return found;
      }
    }
    return search(pack.metrics);
  }

  function make(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function mount(container, hooks) {
    function render() {
      const pack = hooks.getPack(), current = hooks.getCase();
      if (!pack || !current) {container.replaceChildren();return;}
      let idx = 0;
      const content = document.createDocumentFragment();
      const add = make("button", "Duplicate case");
      add.type = "button"; add.className = "quiet";
      add.addEventListener("click", () => {
        const copy = duplicate(pack, current);
        hooks.onDuplicate(copy.id);
      });
      content.append(add);
      const idPrefix = "case-author-field-";
      function control(group, title, value, save, options, help) {
        const wrap = make("div"), label = make("label", title);
        const choices = typeof value === "boolean" ? [true, false] : options;
        let input;
        if (choices) {
          input = make("select");
          for (const choice of choices) {
            const opt = make("option", String(choice));opt.value = String(choice);input.append(opt);
          }
        } else if (typeof value === "number") {
          input = make("input"); input.type = "number"; input.step = "any";
        } else {
          input = make("textarea");input.rows = value.length > 80 ? 3 : 1;
        }
        input.id = idPrefix + idx++; label.htmlFor = input.id; input.value = String(value);
        input.addEventListener(choices || typeof value === "number" ? "change" : "input", () => {
          let next = input.value;
          if (typeof value === "number") {
            if (!next.trim() || !Number.isFinite(input.valueAsNumber)) {
              input.value = String(value); return;
            }
            next = input.valueAsNumber;
          }
          if (typeof value === "boolean") next = next === "true";
          const flags = save(next);
          value = next;
          hooks.onEdit(flags || {});
        });
        wrap.append(label, input);
        if (help) {const hint = make("small", help);hint.className = "foot";wrap.append(hint);}
        group.append(wrap);
      }

      control(content, "Selected case title", current.title || current.id, next => {current.title = next;});
      const params = Object.fromEntries(Object.entries(current).filter(([key]) => !reserved.has(key)));
      const scenarioFields = Object.keys(params).flatMap(key => {
        if (scalar(current[key])) return [{object:current,key,path:[key],value:current[key]}];
        return leaves(current[key], [key]);
      });
      if (scenarioFields.length) {
        content.append(make("h3", "Scenario parameters"));
        const hint = make("p", "These values enter the discussion only where a protocol step uses them.");hint.className="foot";content.append(hint);
      }
      for (const field of scenarioFields) {
        const mirror = field.path.length === 1 && field.key === "manager_statement" &&
          current.private?.manager === field.value;
        control(content, field.path.map(pretty).join(" › "), field.value, next => {
          const old = field.object[field.key]; field.object[field.key] = next;
          if (mirror && current.private.manager === old) {
            current.private.manager = next; return {changedRoles:true};
          }
        }, undefined, mirror ? "The manager’s private brief duplicates this statement. Editing it here updates both copies while they match." : "");
      }

      const fields = leaves(current.truth || {});
      if (fields.length) {
        content.append(make("h3", "Researcher scoring key"));
        const hint = make("p", "Agents do not receive these fields. Keep them consistent with the case evidence and any corresponding scenario parameters.");hint.className="foot";content.append(hint);
        for (const field of fields) {
          control(content, field.path.map(pretty).join(" › "), field.value, next => {field.object[field.key] = next;},
            typeof field.value === "string" ? optionsFor(pack, field) : undefined);
        }
      }
      container.replaceChildren(content);
    }
    return {render};
  }

  const api = {mount, duplicate, leaves, optionsFor};
  if (typeof window !== "undefined") window.CaseEditor = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
