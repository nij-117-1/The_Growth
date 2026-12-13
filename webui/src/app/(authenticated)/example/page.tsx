// src/app/(authenticated)/example/page.tsx
/**
 * Example subapp overview. Shows a page header, summary cards, and a table,
 * which are the building blocks most subapp pages use.
 */
import { Activity, Boxes, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const stats = [
  { label: "Total items", value: "128", icon: Boxes },
  { label: "Active", value: "96", icon: Activity },
  { label: "Completed", value: "32", icon: CheckCircle2 },
];

const rows = [
  { name: "Document ingest", owner: "Alice", status: "Running" },
  { name: "Model evaluation", owner: "Bob", status: "Completed" },
  { name: "Nightly report", owner: "Carol", status: "Queued" },
];

export default function ExamplePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        title="Example App"
        description="A reference page built from the starter's shared components."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>{stat.label}</CardDescription>
              <stat.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent jobs</CardTitle>
          <CardDescription>Sample data. Replace it with your own API calls.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell>{row.owner}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{row.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
