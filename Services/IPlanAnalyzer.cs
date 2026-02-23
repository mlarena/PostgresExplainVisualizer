namespace PostgresExplainVisualizer.Services;

public interface IPlanAnalyzer
{
    List<Models.PlanIssue> Analyze(Models.ExplainPlan plan);
}