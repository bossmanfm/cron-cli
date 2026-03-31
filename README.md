# Cron CLI

Manage scheduled jobs with cron expressions.

## Setup

```bash
npm install
```

## Usage

```bash
# Add job
croncli add backup -s "0 2 * * *" -c "backup.sh"

# List jobs
croncli list

# Run manually
croncli run backup

# Enable/disable
croncli enable backup
croncli disable backup

# Export to crontab
croncli export
```

## Cron Format

```
* * * * *
│ │ │ │ │
│ │ │ │ └── Weekday (0-7)
│ │ │ └──── Month (1-12)
│ │ └────── Day (1-31)
│ └──────── Hour (0-23)
└────────── Minute (0-59)
```

## License

MIT
