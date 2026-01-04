using Microsoft.AspNetCore.Authorization;
using AngularProject.Server.Requirement;

namespace AngularProject.Server.Handler
{
    public class IsAccountNotDisabledHandler : AuthorizationHandler<IsAccountEnabledRequirement>
    {
        protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, IsAccountEnabledRequirement requirement)
        {
            if (context.User.HasClaim(c => c.Type == "Disabled"))
                context.Fail();
            else
                context.Succeed(requirement);
            return Task.CompletedTask;
        }
    }
}
