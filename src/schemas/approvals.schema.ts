/**
 * Claude Approvals file schemas.
 *
 * Policy files: .claude/approvals.yml, documented at
 * https://code.claude.com/docs/en/approvals-policy (docs-baseline/approvals-policy.md).
 * Classifier definitions: .claude/classifiers/<name>/def.yml, documented at
 * https://code.claude.com/docs/en/approvals-classifiers (docs-baseline/approvals-classifiers.md).
 *
 * Policy objects are strict: "Approvals refuses a file that has an unknown key". The
 * classifier docs don't say that, so the definition schema leaves unknown keys alone.
 * Conditions are checked for type and length only; their expression language isn't parsed.
 */

import { z } from 'zod';
import { isObject } from '../utils/type-guards';

/** A reference to a local, written "@name" */
const LocalReference = z.string().regex(/^@\S+$/, 'Must be a "@name" reference to a local');

const Mode = z.enum(['enforce', 'observe']);
const Nested = z.enum(['overwrite', 'inherit', 'bypass']);
const Run = z.enum(['sequential', 'parallel']);

/** true, false, or one condition string, up to 4,096 characters */
const Condition = z.union([z.boolean(), z.string().max(4096)]);

/** One line of text, up to 1,000 characters */
const Purpose = z
  .string()
  .max(1000)
  .refine((value) => !value.includes('\n'), 'Must be one line');

/** humans, bots, everyone, nobody, a login, a team, bot:<name>, a fact, or a list of these */
const PeopleList = z.union([z.string(), z.array(z.string()).max(1024)]);

const SeatSet = z.strictObject({
  count: z.number().int().min(1).max(16),
  from: PeopleList,
});

const Seats = z.union([
  z.number().int().min(0).max(16),
  z
    .array(z.union([SeatSet, LocalReference]))
    .min(1)
    .max(8),
  LocalReference,
]);

/** Every field is optional here: an override's verdict replaces only the fields it writes */
/** Seconds in each max_age unit */
const DURATION_UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

/** "A whole number and s, m, h, or d, from 1m to 83d". A malformed value is left to the format check. */
function isMaxAgeInRange(value: string): boolean {
  const match = /^([1-9]\d*)([smhd])$/.exec(value);
  if (!match) return true;
  const seconds = Number(match[1]) * DURATION_UNIT_SECONDS[match[2]];
  return seconds >= 60 && seconds <= 83 * 86400;
}

export const ApprovalsVerdictSchema = z.strictObject({
  claude: z.enum(['approves', 'comments', 'blocks']).optional(),
  seats: Seats.optional(),
  max_age: z
    .string()
    .regex(/^[1-9]\d*[smhd]$/, 'Must be a whole number followed by s, m, h, or d')
    .refine(isMaxAgeInRange, 'Must be from 1m to 83d')
    .optional(),
});

const Reuse = z.union([
  z.boolean(),
  z.string().max(4096),
  z.record(z.string(), z.union([z.boolean(), z.string().max(4096)])),
]);

const Findings = z.strictObject({
  resolution: z.union([
    PeopleList,
    z.record(z.string(), PeopleList),
    z.array(z.strictObject({ if: Condition.optional(), from: PeopleList })).max(16),
  ]),
});

const Use = z.array(LocalReference).max(8);

const Paths = z.union([z.array(z.string()).min(1).max(1024), LocalReference]);

export const ApprovalsOverrideSchema = z
  .strictObject({
    if: Condition,
    verdict: z.union([ApprovalsVerdictSchema, LocalReference]).optional(),
    reuse: Reuse.optional(),
    findings: Findings.optional(),
    purpose: Purpose.optional(),
    use: Use.optional(),
  })
  .refine(
    (override) =>
      (override.use?.length ?? 0) > 0 ||
      override.verdict !== undefined ||
      override.reuse !== undefined ||
      override.findings !== undefined,
    'An override needs at least one of verdict, reuse, or findings'
  );

/**
 * The keys `use` copies from a local into a rule: "the verdict, override, if, paths, reuse,
 * advisory, and findings keys". A rule writes them directly too.
 */
const COPYABLE_RULE_KEYS = {
  paths: Paths.optional(),
  verdict: z.union([ApprovalsVerdictSchema, LocalReference]).optional(),
  if: Condition.optional(),
  override: z
    .union([z.array(z.union([ApprovalsOverrideSchema, LocalReference])).max(16), LocalReference])
    .optional(),
  advisory: z.array(z.string()).max(1024).optional(),
  reuse: Reuse.optional(),
  findings: Findings.optional(),
};

/** A local that a rule copies with `use` */
const UsedLocalSchema = z.object(COPYABLE_RULE_KEYS);

export const ApprovalsRuleSchema = z
  .strictObject({
    purpose: Purpose,
    ...COPYABLE_RULE_KEYS,
    use: Use.optional(),
    mode: Mode.optional(),
    nested: Nested.optional(),
    run: Run.optional(),
  })
  .superRefine((rule, context) => {
    // A rule that copies keys with `use` is checked for them after the copy, in the file's
    // refinement, where the locals are known. An empty `use` copies nothing.
    const copiesKeys = (rule.use?.length ?? 0) > 0;

    if (!copiesKeys && rule.paths === undefined) {
      context.addIssue({ code: 'custom', path: ['paths'], message: 'A rule needs paths' });
    }
    if (
      !copiesKeys &&
      rule.verdict === undefined &&
      rule.advisory === undefined &&
      rule.findings === undefined
    ) {
      context.addIssue({
        code: 'custom',
        message: 'A rule needs at least one of verdict, advisory, or findings',
      });
    }

    if (Array.isArray(rule.paths)) {
      checkPathPatterns(rule.paths, ['paths'], context);
    }
  });

/**
 * The documented pattern rules: "infra/ is refused", "A rule needs at least one pattern with
 * no !", and at most 256 patterns, not counting "!" items.
 */
function checkPathPatterns(
  patterns: string[],
  path: PropertyKey[],
  context: z.RefinementCtx
): void {
  if (patterns.some((pattern) => pattern.endsWith('/'))) {
    context.addIssue({
      code: 'custom',
      path,
      message: 'A pattern can\'t end with "/". Write "dir/**" to match a folder',
    });
  }
  const included = patterns.filter((pattern) => !pattern.startsWith('!'));
  if (included.length === 0) {
    context.addIssue({
      code: 'custom',
      path,
      message: 'A rule needs at least one pattern without "!"',
    });
  }
  if (included.length > 256) {
    context.addIssue({
      code: 'custom',
      path,
      message: 'A rule can have at most 256 patterns, not counting "!" items',
    });
  }
}

/**
 * The value a rule copies with `use` for a key it doesn't write itself: the last local that has
 * the key wins, as with verdict fields. Undefined when no local in this file provides it.
 */
function copiedFromUse(
  rule: ApprovalsRule,
  locals: Record<string, unknown>,
  key: keyof typeof COPYABLE_RULE_KEYS
): unknown {
  let value: unknown;
  for (const reference of rule.use ?? []) {
    const local = locals[reference.slice(1)];
    if (isObject(local) && local[key] !== undefined) {
      value = local[key];
    }
  }
  return value;
}

/**
 * How many overrides a rule ends up with: its own list or the one it copies with `use`, either
 * written in place or as a "@name" reference to a local. Zero when this file alone can't tell.
 */
function overrideCountAfterUse(rule: ApprovalsRule, locals: Record<string, unknown>): number {
  const overrides = rule.override ?? copiedFromUse(rule, locals, 'override');
  const list = typeof overrides === 'string' ? locals[overrides.slice(1)] : overrides;
  return Array.isArray(list) ? list.length : 0;
}

type Verdict = z.infer<typeof ApprovalsVerdictSchema>;
type ApprovalsRule = z.infer<typeof ApprovalsRuleSchema>;

/** The fields a verdict can have */
const VERDICT_FIELDS = ['claude', 'seats', 'max_age'] as const;

/**
 * Copy only a verdict's fields. A local's other keys are reported by checkUsedLocals, and
 * copying every key would let one large local multiply the work across every rule that uses it.
 */
function copyVerdictFields(target: Verdict, source: Record<string, unknown>): void {
  for (const field of VERDICT_FIELDS) {
    if (source[field] !== undefined) {
      (target as Record<string, unknown>)[field] = source[field];
    }
  }
}

/**
 * The verdict a rule ends up with: `use` copies verdicts from locals key by key, and the
 * rule's own fields replace them. Undefined when this file alone can't tell, such as when a
 * rule uses a local from a parent policy file.
 */
function resolveVerdict(rule: ApprovalsRule, locals: Record<string, unknown>): Verdict | undefined {
  const merged: Verdict = {};
  let hasVerdict = false;

  for (const reference of rule.use ?? []) {
    const local = locals[reference.slice(1)];
    if (local === undefined) return undefined;
    if (!isObject(local) || local.verdict === undefined) continue;
    if (!isObject(local.verdict)) return undefined;
    copyVerdictFields(merged, local.verdict);
    hasVerdict = true;
  }

  const ownVerdict =
    typeof rule.verdict === 'string' ? locals[rule.verdict.slice(1)] : rule.verdict;
  if (typeof rule.verdict === 'string' && !isObject(ownVerdict)) return undefined;
  if (isObject(ownVerdict)) {
    copyVerdictFields(merged, ownVerdict);
    hasVerdict = true;
  }

  return hasVerdict ? merged : undefined;
}

/**
 * The keys a rule or override that uses locals ends up with: its own keys plus the ones `use`
 * copies. Undefined when a referenced local isn't a map in this file, such as one from a parent
 * policy file, since the copied keys can't be known.
 */
function keysAfterUse(
  item: { use?: string[] },
  locals: Record<string, unknown>
): Set<string> | undefined {
  const keys = new Set(
    Object.entries(item)
      .filter(([, value]) => value !== undefined)
      .map(([key]) => key)
  );
  for (const reference of item.use ?? []) {
    const local = locals[reference.slice(1)];
    if (!isObject(local)) return undefined;
    for (const key of Object.keys(COPYABLE_RULE_KEYS)) {
      if (local[key] !== undefined) keys.add(key);
    }
  }
  return keys;
}

/** An override that uses locals needs at least one of verdict, reuse, or findings after the copy */
function checkOverrideKeysAfterUse(
  rule: ApprovalsRule,
  index: number,
  locals: Record<string, unknown>,
  context: z.RefinementCtx
): void {
  if (!Array.isArray(rule.override)) return;
  rule.override.forEach((override, overrideIndex) => {
    if (typeof override === 'string' || (override.use?.length ?? 0) === 0) return;
    const keys = keysAfterUse(override, locals);
    if (keys === undefined) return;
    if (!['verdict', 'reuse', 'findings'].some((key) => keys.has(key))) {
      context.addIssue({
        code: 'custom',
        path: ['rules', index, 'override', overrideIndex],
        message: 'An override needs at least one of verdict, reuse, or findings',
      });
    }
  });
}

/** A rule needs paths, and at least one of verdict, advisory, or findings, after use copies keys */
function checkKeysAfterUse(
  rule: ApprovalsRule,
  index: number,
  locals: Record<string, unknown>,
  context: z.RefinementCtx
): void {
  const keys = keysAfterUse(rule, locals);
  if (keys === undefined) return;
  if (!keys.has('paths')) {
    context.addIssue({
      code: 'custom',
      path: ['rules', index, 'paths'],
      message: 'A rule needs paths',
    });
  }
  if (!['verdict', 'advisory', 'findings'].some((key) => keys.has(key))) {
    context.addIssue({
      code: 'custom',
      path: ['rules', index],
      message: 'A rule needs at least one of verdict, advisory, or findings',
    });
  }
}

/** "In a rule's verdict, write claude, and write seats unless claude is blocks" */
function checkRuleVerdict(verdict: Verdict, index: number, context: z.RefinementCtx): void {
  const path = ['rules', index, 'verdict'];
  if (verdict.claude === undefined) {
    context.addIssue({
      code: 'custom',
      path: [...path, 'claude'],
      message: "A rule's verdict needs claude",
    });
  }
  const blocks = verdict.claude === 'blocks';
  if (!blocks && verdict.claude !== undefined && verdict.seats === undefined) {
    context.addIssue({
      code: 'custom',
      path: [...path, 'seats'],
      message: "A rule's verdict needs seats unless claude is blocks",
    });
  }
  if (blocks && verdict.seats !== undefined) {
    context.addIssue({
      code: 'custom',
      path: [...path, 'seats'],
      message: 'seats is refused with claude: blocks',
    });
  }
}

/**
 * Check each local by how a rule uses it: one copied with `use` against the keys `use` copies,
 * and one that stands for a whole verdict against the verdict schema. Each local is checked
 * once. A name this file doesn't define comes from a parent policy file and isn't checked.
 */
function checkUsedLocals(
  policy: { rules: ApprovalsRule[]; locals?: Record<string, unknown> },
  context: z.RefinementCtx
): void {
  const locals = policy.locals ?? {};
  const checked = new Set<string>();
  const check = (reference: string, schema: z.ZodType): void => {
    const name = reference.slice(1);
    if (checked.has(name) || locals[name] === undefined) return;
    checked.add(name);
    const result = schema.safeParse(locals[name]);
    if (result.success) return;
    for (const issue of result.error.issues) {
      context.addIssue({
        code: 'custom',
        path: ['locals', name, ...issue.path],
        message: issue.message,
      });
    }
  };

  for (const rule of policy.rules) {
    for (const reference of rule.use ?? []) {
      check(reference, UsedLocalSchema);
    }
    if (typeof rule.verdict === 'string') {
      check(rule.verdict, ApprovalsVerdictSchema);
    }
  }
}

/** .claude/approvals.yml */
export const ApprovalsPolicySchema = z
  .strictObject({
    version: z.literal(1),
    rules: z.array(ApprovalsRuleSchema).max(512),
    mode: Mode.optional(),
    nested: Nested.optional(),
    run: Run.optional(),
    locals: z
      .record(z.string(), z.unknown())
      .refine((locals) => Object.keys(locals).length <= 512, 'A file can have at most 512 locals')
      .optional(),
  })
  .superRefine((policy, context) => {
    checkUsedLocals(policy, context);
    policy.rules.forEach((rule, index) => {
      if ((rule.use?.length ?? 0) > 0) {
        checkKeysAfterUse(rule, index, policy.locals ?? {}, context);
      }
      checkOverrideKeysAfterUse(rule, index, policy.locals ?? {}, context);
      if (rule.paths === undefined) {
        const copiedPaths = copiedFromUse(rule, policy.locals ?? {}, 'paths');
        if (Array.isArray(copiedPaths)) {
          const patterns = copiedPaths.filter(
            (pattern): pattern is string => typeof pattern === 'string'
          );
          checkPathPatterns(patterns, ['rules', index, 'paths'], context);
        }
      }
      const verdict = resolveVerdict(rule, policy.locals ?? {});
      if (verdict !== undefined) {
        checkRuleVerdict(verdict, index, context);
      }
    });
    const overrideCount = policy.rules.reduce(
      (count, rule) => count + overrideCountAfterUse(rule, policy.locals ?? {}),
      0
    );
    if (overrideCount > 128) {
      context.addIssue({
        code: 'custom',
        path: ['rules'],
        message: `A file can have at most 128 overrides, not ${overrideCount}`,
      });
    }
  });

/** Output and input names and values: lower-case letters, digits, and _ */
const ClassifierWord = z
  .string()
  .regex(/^[a-z0-9_]+$/, 'Must use only lower-case letters, digits, and _');

const RESERVED_OUTPUT_VALUES = ['true', 'false', 'error', 'incomplete', 'complete'];

const OutputValue = ClassifierWord.refine(
  (value) => !RESERVED_OUTPUT_VALUES.includes(value),
  `An output value can't be ${RESERVED_OUTPUT_VALUES.join(', ')}`
);

const Output = z.discriminatedUnion('type', [
  z.object({ type: z.literal('criteria'), values: z.array(OutputValue).min(1) }),
  z.object({ type: z.literal('ordinal'), values: z.array(OutputValue).min(1) }),
  z.object({ type: z.literal('numeric'), min: z.number().int(), max: z.number().int() }),
]);

const Input = z
  .object({
    default: z.union([z.string(), z.number()]),
    values: z.array(ClassifierWord).min(1).optional(),
    min: z.number().int().optional(),
    max: z.number().int().optional(),
    merge: z.enum(['left', 'right', 'min', 'max', 'list']).optional(),
  })
  .refine(
    (input) => input.values !== undefined || (input.min !== undefined && input.max !== undefined),
    'An input needs values, or min and max'
  );

/**
 * Check the names in an outputs or inputs map. A refinement on the map, unlike one on the
 * record's key schema, keeps the reason in the message.
 */
function checkClassifierNames(names: string[], context: z.RefinementCtx, reserved: string[] = []) {
  for (const name of names) {
    if (!/^[a-z0-9_]+$/.test(name)) {
      context.addIssue({
        code: 'custom',
        path: [name],
        message: 'Must use only lower-case letters, digits, and _',
      });
    }
    if (reserved.includes(name)) {
      context.addIssue({
        code: 'custom',
        path: [name],
        message: `An output can't be named ${name}`,
      });
    }
  }
}

/** .claude/classifiers/<name>/def.yml */
export const ClassifierDefinitionSchema = z.object({
  version: z.literal(1),
  description: Purpose,
  model: z.string().min(1),
  prompt: z.string().optional(),
  outputs: z
    .record(z.string(), Output)
    .superRefine((outputs, context) =>
      checkClassifierNames(Object.keys(outputs), context, ['severity'])
    )
    .optional(),
  inputs: z
    .record(z.string(), Input)
    .superRefine((inputs, context) => checkClassifierNames(Object.keys(inputs), context))
    .optional(),
  tools: z.array(z.enum(['findings', 'comment', 'code', 'labels', 'reviewers'])).optional(),
  budget: z
    .object({
      time: z.number().int().positive().optional(),
      cost: z.number().int().positive().optional(),
    })
    .optional(),
});
