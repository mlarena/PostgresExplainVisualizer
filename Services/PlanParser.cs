using System.Text.Json;
using PostgresExplainVisualizer.Models;

namespace PostgresExplainVisualizer.Services;

public class PlanParser : IPlanParser
{
    public ExplainPlan Parse(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
            throw new ArgumentException("JSON план не может быть пустым");

        var options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = System.Text.Json.Serialization.JsonNumberHandling.AllowReadingFromString,
            AllowTrailingCommas = true,
            ReadCommentHandling = JsonCommentHandling.Skip
        };
        
        try
        {
            var plans = JsonSerializer.Deserialize<List<ExplainPlan>>(json, options);
            
            if (plans == null || !plans.Any())
                throw new InvalidOperationException("Не удалось распарсить план: пустой массив");
            
            var plan = plans.First();
            
            if (plan.Root == null)
                throw new InvalidOperationException("План не содержит корневого узла (Plan)");
            
            return plan;
        }
        catch (JsonException ex)
        {
            throw new InvalidOperationException($"Ошибка парсинга JSON: {ex.Message}", ex);
        }
    }
}