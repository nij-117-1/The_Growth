/**
 * The device's calendar day, for pages and actions that would otherwise use the server clock.
 * The browser writes it to a cookie (see DeviceDaySync). It holds a date only.
 */
import "server-only";
import { cookies } from "next/headers";
import { resolveDay } from "@/features/tools/food-diary/lib/days";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { DEVICE_DAY_COOKIE } from "./cookie";

/** The device day when it is within two days of the server day, otherwise the server day. */
export async function getDeviceDay(): Promise<string> {
  return resolveDay((await cookies()).get(DEVICE_DAY_COOKIE)?.value, dateKey(new Date()));
}
