using Microsoft.AspNetCore.Mvc;
using PostgresExplainVisualizer.Models;

namespace PostgresExplainVisualizer.ViewComponents;

public class PlanTreeViewComponent : ViewComponent
{
    public IViewComponentResult Invoke(VisualizationData data)
    {
        return View(data);
    }
}