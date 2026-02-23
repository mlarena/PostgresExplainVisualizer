using PostgresExplainVisualizer.Models;

namespace PostgresExplainVisualizer.Services;

public class PlanAnalyzer : IPlanAnalyzer
{
    public List<PlanIssue> Analyze(ExplainPlan plan)
    {
        var issues = new List<PlanIssue>();
        if (plan?.Root != null)
        {
            AnalyzeNode(plan.Root, issues);
        }
        return issues;
    }

    private void AnalyzeNode(PlanNode node, List<PlanIssue> issues)
    {
        if (node.NodeType == "Seq Scan" && node.PlanRows > 10000)
        {
            issues.Add(new PlanIssue
            {
                Severity = "warning",
                NodeType = node.NodeType,
                Message = $"Seq Scan на {node.RelationName} ({node.PlanRows:N0} rows, {node.ActualRows:N0} actual)",
                Recommendation = $"Рассмотрите индекс на колонки: {GetColumnsFromCondition(node.Filter)}"
            });
        }

        if (node.ActualRows.HasValue && node.PlanRows > 0)
        {
            var ratio = node.ActualRows.Value / node.PlanRows;
            if (ratio < 0.1 || ratio > 10)
            {
                issues.Add(new PlanIssue
                {
                    Severity = "warning",
                    NodeType = node.NodeType,
                    Message = $"Неточная оценка: ожидалось {node.PlanRows:N0}, получено {node.ActualRows:N0} (x{ratio:F1})",
                    Recommendation = $"Выполните ANALYZE {node.Schema}.{node.RelationName}"
                });
            }
        }

        if (node.NodeType == "Hash Join" && node.ActualTotalTime > 100)
        {
            issues.Add(new PlanIssue
            {
                Severity = "info",
                NodeType = node.NodeType,
                Message = $"Hash Join занял {node.ActualTotalTime:F1}ms",
                Recommendation = $"Убедитесь в наличии индекса на {node.HashCondition}"
            });
        }

        if (node.SharedReadBlocks > 1000)
        {
            issues.Add(new PlanIssue
            {
                Severity = "info",
                NodeType = node.NodeType,
                Message = $"Чтение с диска: {node.SharedReadBlocks} блоков",
                Recommendation = "Увеличьте shared_buffers или оптимизируйте запрос"
            });
        }

        if (node.HashBatches > 1 || node.TempWrittenBlocks > 0)
        {
            issues.Add(new PlanIssue
            {
                Severity = "critical",
                NodeType = node.NodeType,
                Message = $"Hash spill на диск: {node.HashBatches} batches, {node.TempWrittenBlocks} temp blocks",
                Recommendation = "Увеличьте work_mem"
            });
        }

        if (node.Children != null)
        {
            foreach (var child in node.Children)
            {
                AnalyzeNode(child, issues);
            }
        }
    }

    private string GetColumnsFromCondition(string condition)
    {
        if (string.IsNullOrEmpty(condition)) return "N/A";
        var parts = condition.Split(new[] { '=', '>', '<', ' ' }, StringSplitOptions.RemoveEmptyEntries);
        return parts.FirstOrDefault() ?? "N/A";
    }
}