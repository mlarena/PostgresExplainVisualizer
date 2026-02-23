namespace PostgresExplainVisualizer.Services;

public interface IPlanParser
{
    Models.ExplainPlan Parse(string json);
}