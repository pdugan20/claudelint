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

/** A reference to a local, written "@name" */
const LocalReference = z.string().regex(/^@\S+$/, 'Must be a "@name" reference to a local');

const Mode = z.enum(['enforce', 'observe']);
const Nested = z.enum(['overwrite', 'inherit']);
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
export const ApprovalsVerdictSchema = z.strictObject({
  claude: z.enum(['approves', 'comments', 'blocks']).optional(),
  seats: Seats.optional(),
  max_age: z
    .string()
    .regex(/^[1-9]\d*[smhd]$/, 'Must be a whole number followed by s, m, h, or d')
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
    z.array(z.strictObject({ if: z.string().max(4096).optional(), from: PeopleList })).max(16),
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
      override.use !== undefined ||
      override.verdict !== undefined ||
      override.reuse !== undefined ||
      override.findings !== undefined,
    'An override needs at least one of verdict, reuse, or findings'
  );

export const ApprovalsRuleSchema = z
  .strictObject({
    purpose: Purpose,
    paths: Paths.optional(),
    verdict: z.union([ApprovalsVerdictSchema, LocalReference]).optional(),
    if: Condition.optional(),
    override: z
      .union([z.array(z.union([ApprovalsOverrideSchema, LocalReference])).max(16), LocalReference])
      .optional(),
    advisory: z.array(z.string()).max(1024).optional(),
    reuse: Reuse.optional(),
    findings: Findings.optional(),
    use: Use.optional(),
    mode: Mode.optional(),
    nested: Nested.optional(),
    run: Run.optional(),
  })
  .superRefine((rule, context) => {
    // `use` can copy paths, verdict, advisory, and findings from a local, so a rule that
    // uses a local may leave them out.
    const copiesKeys = rule.use !== undefined;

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
      const patterns = rule.paths;
      if (patterns.some((pattern) => pattern.endsWith('/'))) {
        context.addIssue({
          code: 'custom',
          path: ['paths'],
          message: 'A pattern can\'t end with "/". Write "dir/**" to match a folder',
        });
      }
      const included = patterns.filter((pattern) => !pattern.startsWith('!'));
      if (included.length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['paths'],
          message: 'A rule needs at least one pattern without "!"',
        });
      }
      if (included.length > 256) {
        context.addIssue({
          code: 'custom',
          path: ['paths'],
          message: 'A rule can have at most 256 patterns, not counting "!" items',
        });
      }
    }

    if (typeof rule.verdict === 'object') {
      if (rule.verdict.claude === undefined) {
        context.addIssue({
          code: 'custom',
          path: ['verdict', 'claude'],
          message: "A rule's verdict needs claude",
        });
      }
      const blocks = rule.verdict.claude === 'blocks';
      if (!blocks && rule.verdict.claude !== undefined && rule.verdict.seats === undefined) {
        context.addIssue({
          code: 'custom',
          path: ['verdict', 'seats'],
          message: "A rule's verdict needs seats unless claude is blocks",
        });
      }
      if (blocks && rule.verdict.seats !== undefined) {
        context.addIssue({
          code: 'custom',
          path: ['verdict', 'seats'],
          message: 'seats is refused with claude: blocks',
        });
      }
    }
  });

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
    const overrideCount = policy.rules.reduce(
      (count, rule) => count + (Array.isArray(rule.override) ? rule.override.length : 0),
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
