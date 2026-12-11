/* Tool list for the Tools section. Edit here, then run: python3 tools/render-tools.py
   icon = file name (without .svg) in images/tools/, made by tools/build-logos.py. No icon = initials tile.
   core = shown first and emphasized. abbr = initials shown when there is no logo. */
window.TOOLS = {
  "layers": [
    { "id": "product", "name": "Product", "tools": [
      {"name": "Jira", "core": true, "icon": "jira"},
      {"name": "Figma", "core": true, "icon": "figma"},
      {"name": "Confluence", "icon": "confluence"},
      {"name": "FigJam", "abbr": "FJ"},
      {"name": "Notion", "icon": "notion"},
      {"name": "Google Analytics", "abbr": "GA", "icon": "google-analytics"},
      {"name": "A/B testing", "abbr": "AB"},
      {"name": "Excel", "abbr": "XL", "icon": "excel"},
      {"name": "PowerPoint", "abbr": "PP", "icon": "powerpoint"},
      {"name": "Google Workspace", "icon": "google-workspace"},
      {"name": "Microsoft Teams", "abbr": "MT", "icon": "microsoft-teams"},
      {"name": "SharePoint", "abbr": "SP"},
      {"name": "Slack", "icon": "slack"}
    ]},
    { "id": "front", "name": "Front end", "tools": [
      {"name": "Angular", "core": true, "icon": "angular"},
      {"name": "TypeScript", "core": true, "icon": "typescript"},
      {"name": "AngularJS", "icon": "angular"},
      {"name": "React", "icon": "react"},
      {"name": "JavaScript", "icon": "javascript"},
      {"name": "HTML", "icon": "html"},
      {"name": "CSS", "icon": "css"},
      {"name": "Bootstrap", "icon": "bootstrap"},
      {"name": "jQuery", "icon": "jquery"}
    ]},
    { "id": "back", "name": "Back end", "tools": [
      {"name": "C#", "core": true, "icon": "csharp"},
      {"name": ".NET Framework", "core": true, "icon": "dotnet"},
      {"name": "Python", "core": true, "icon": "python"},
      {"name": "ASP.NET Web API", "abbr": "API", "icon": "dotnet"},
      {"name": "Node.js", "icon": "nodejs"},
      {"name": "npm", "abbr": "npm", "icon": "npm"},
      {"name": "C++", "icon": "cplusplus"},
      {"name": "PowerShell", "icon": "powershell"},
      {"name": "REST", "abbr": "RE"},
      {"name": "JSON", "icon": "json"},
      {"name": "Postman", "icon": "postman"}
    ]},
    { "id": "data", "name": "Data", "tools": [
      {"name": "SQL", "abbr": "SQL", "core": true, "icon": "sql"},
      {"name": "PL/SQL", "abbr": "PL", "core": true, "icon": "plsql"},
      {"name": "Oracle Database", "abbr": "Or", "core": true},
      {"name": "Toad", "abbr": "TD"},
      {"name": "PostgreSQL", "icon": "postgresql"},
      {"name": "MongoDB", "icon": "mongodb"},
      {"name": "Firebase", "icon": "firebase"},
      {"name": "Apache NiFi", "abbr": "Ni", "icon": "apache-nifi"},
      {"name": "Google Maps API", "abbr": "GM", "icon": "google-maps"},
      {"name": "Trillium", "abbr": "Tr"},
      {"name": "GeoJSON", "abbr": "GJ", "icon": "geojson"}
    ]},
    { "id": "ship", "name": "Ship and run", "tools": [
      {"name": "Splunk", "abbr": "Sp", "core": true},
      {"name": "Git", "icon": "git"},
      {"name": "GitHub", "icon": "github"},
      {"name": "Bitbucket", "icon": "bitbucket"},
      {"name": "Jenkins", "icon": "jenkins"},
      {"name": "Groovy", "abbr": "Gr"},
      {"name": "Chef Infra", "abbr": "CI", "icon": "chef"},
      {"name": "Chef Habitat", "abbr": "CH"},
      {"name": "Ruby", "icon": "ruby"},
      {"name": "Ansible", "icon": "ansible"},
      {"name": "YAML", "icon": "yaml"},
      {"name": "IIS", "abbr": "IIS"},
      {"name": "Windows Server", "icon": "windows"},
      {"name": "Unix / Linux shell", "icon": "bash"},
      {"name": "SonarQube", "icon": "sonarqube"},
      {"name": "Checkmarx", "abbr": "CX", "icon": "checkmarx"},
      {"name": "NVDA", "abbr": "NV"}
    ]}
  ],
  "ai": [
    {"name": "ChatGPT / OpenAI API", "abbr": "AI", "icon": "openai-light"},
    {"name": "Claude Code", "abbr": "CC", "icon": "claude"},
    {"name": "GitHub Copilot", "abbr": "GC", "icon": "copilot-light"},
    {"name": "Gemini", "abbr": "Ge", "icon": "gemini"},
    {"name": "Perplexity", "abbr": "Px", "icon": "perplexity"}
  ],
  "also": [
    {"name": "Arduino", "icon": "arduino"},
    {"name": "Raspberry Pi", "icon": "raspberry-pi"},
    {"name": "MATLAB", "icon": "matlab"},
    {"name": "Simulink", "abbr": "SL"},
    {"name": "VS Code", "icon": "vscode"},
    {"name": "Visual Studio", "icon": "visual-studio"},
    {"name": "IntelliJ", "icon": "intellij"},
    {"name": "Notepad++", "abbr": "N+"}
  ]
};
