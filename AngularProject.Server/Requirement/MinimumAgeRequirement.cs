using Microsoft.AspNetCore.Authorization;

namespace AngularProject.Server.Requirement
{
    public class MinimumAgeRequirement : IAuthorizationRequirement
    {
        public MinimumAgeRequirement(int minimumAge) =>
            MinimumAge = minimumAge;
        public int MinimumAge { get; }

    }
}
