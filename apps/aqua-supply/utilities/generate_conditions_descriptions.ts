interface Condition {
  field: string;
  operator: string;
  value: string | string[];
  mergeOperator?: 'and' | 'or';
}

interface ConditionGroup {
  conditions: Condition[];
}

interface FieldOption {
  label: string;
  value: string;
}

interface OperatorOption {
  label: string;
  value: string;
}

export const generateSingleConditionDescription = (
  group: ConditionGroup,
  fieldOptions: FieldOption[],
  operatorOptions: OperatorOption[],
  getDisplayValue?: (condition: Condition) => string
): string => {
  if (!group.conditions.length) return '';

  return group.conditions
    .map((condition, index) => {
      if (!condition.field || !condition.operator || !condition.value) return '';

      const field = fieldOptions.find(f => f.value === condition.field)?.label || condition.field;
      const operator =
        operatorOptions.find(o => o.value === condition.operator)?.label || condition.operator;

      // Use custom display value function if provided, otherwise use default logic
      let valueDisplay = '';
      if (getDisplayValue) {
        valueDisplay = getDisplayValue(condition);
      } else {
        // Handle array values
        if (Array.isArray(condition.value)) {
          valueDisplay = `[${condition.value.join(', ')}]`;
        } else {
          valueDisplay = `"${condition.value}"`;
        }
      }

      const nextCondition = group.conditions[index + 1];
      const mergeText = nextCondition ? ` ${nextCondition.mergeOperator || 'and'} ` : '';

      return `the ${field} ${operator} ${valueDisplay}${mergeText}`;
    })
    .join('');
};

export const generateCombinedDescription = (
  conditionGroups: ConditionGroup[],
  fieldOptions: FieldOption[],
  operatorOptions: OperatorOption[],
  groupMergeOperator: 'and' | 'or',
  getDisplayValue?: (condition: Condition) => string
): string => {
  if (conditionGroups.length <= 1) return '';

  const validGroups = conditionGroups.filter(group =>
    group.conditions.some(c => c.field && c.operator && c.value)
  );

  if (validGroups.length === 0) return '';

  const groupDescriptions = validGroups.map(group => {
    const desc = generateSingleConditionDescription(
      group,
      fieldOptions,
      operatorOptions,
      getDisplayValue
    );
    return desc ? `(${desc})` : '';
  });

  if (groupDescriptions.length === 1) {
    return '';
  }

  return `Records are included if ${groupDescriptions.join(` ${groupMergeOperator} `)}`;
};
